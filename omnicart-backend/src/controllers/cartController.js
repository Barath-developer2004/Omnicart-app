const { pool } = require('../config/postgres');
const Product = require('../models/Product');
const Order = require('../models/Order');

exports.addToCart = async (req, res) => {
    const { productId } = req.body;
    const userId = req.user.id;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const inventoryCheck = await client.query('SELECT stock_available FROM inventory WHERE product_id = $1 FOR UPDATE', [productId]);
        if (inventoryCheck.rows.length === 0 || inventoryCheck.rows[0].stock_available <= 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Out of stock or currently locked by another user!' });
        }
        await client.query('UPDATE inventory SET stock_available = stock_available - 1 WHERE product_id = $1', [productId]);
        const expiresAt = new Date(Date.now() + 10 * 60000);
        await client.query('INSERT INTO cart_locks (user_id, product_id, expires_at) VALUES ($1, $2, $3)', [userId, productId, expiresAt]);
        await client.query('COMMIT');
        res.status(200).json({ message: 'Item successfully added to cart and locked for 10 minutes.' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Failed to add item to cart due to high concurrency.', details: err.message });
    } finally {
        client.release();
    }
};

exports.getCart = async (req, res) => {
    const userId = req.user.id;
    try {
        const { rows } = await pool.query('SELECT product_id, COUNT(*) as quantity FROM cart_locks WHERE user_id = $1 GROUP BY product_id', [userId]);
        if (rows.length === 0) return res.status(200).json({ items: [], total: 0 });
        const productIds = rows.map(r => r.product_id);
        const products = await Product.find({ _id: { $in: productIds } });
        let total = 0;
        const items = rows.map(row => {
            const prod = products.find(p => p._id.toString() === row.product_id);
            if (!prod) return null;
            const quantity = parseInt(row.quantity, 10);
            total += prod.price * quantity;
            return { productId: prod._id, name: prod.name, price: prod.price, imageUrl: prod.imageUrl, quantity };
        }).filter(Boolean);
        res.status(200).json({ items, total });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch cart', details: err.message });
    }
};

exports.removeFromCart = async (req, res) => {
    const { productId } = req.params;
    const userId = req.user.id;
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Find single lock to delete
        const lockRes = await client.query('SELECT id FROM cart_locks WHERE user_id = $1 AND product_id = $2 FOR UPDATE LIMIT 1', [userId, productId]);
        
        if (lockRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Item not found in cart.' });
        }
        
        const lockId = lockRes.rows[0].id;
        
        // Delete that specific lock
        await client.query('DELETE FROM cart_locks WHERE id = $1', [lockId]);
        
        // Restore stock
        await client.query('UPDATE inventory SET stock_available = stock_available + 1 WHERE product_id = $1', [productId]);
        
        await client.query('COMMIT');
        res.status(200).json({ message: 'Item removed from cart, inventory restored.' });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Failed to remove item.', details: err.message });
    } finally {
        client.release();
    }
};

exports.checkout = async (req, res) => {
    const userId = req.user.id;
    const { shippingAddress, mobileNumber } = req.body;
    
    if (!shippingAddress || !mobileNumber) {
        return res.status(400).json({ error: 'Shipping address and mobile number are required.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const lockResult = await client.query('SELECT id, product_id FROM cart_locks WHERE user_id = $1 FOR UPDATE', [userId]);
        const lockRows = lockResult.rows;
        if (lockRows.length === 0) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Cart is empty or locks expired!' }); }
        
        // Group by product_id inside Node.js to avoid PostgreSQL GROUP BY + FOR UPDATE conflict
        const itemMap = {};
        lockRows.forEach(row => {
             itemMap[row.product_id] = (itemMap[row.product_id] || 0) + 1;
        });
        const rows = Object.keys(itemMap).map(productId => ({ product_id: productId, quantity: itemMap[productId] }));

        const productIds = rows.map(r => r.product_id);
        const products = await Product.find({ _id: { $in: productIds } });
        let totalAmount = 0;
        const orderItems = rows.map(row => {
            const prod = products.find(p => p._id.toString() === row.product_id);
            const quantity = parseInt(row.quantity, 10);
            totalAmount += prod.price * quantity;
            return { productId: prod._id.toString(), quantity, price: prod.price, name: prod.name };
        });
        await client.query('DELETE FROM cart_locks WHERE user_id = $1', [userId]);

        const order = new Order({ 
            userId: userId.toString(), 
            shippingAddress, 
            mobileNumber, 
            items: orderItems, 
            totalAmount, 
            status: 'Completed' 
        });
        await order.save();
        await client.query('COMMIT');
        res.status(200).json({ message: 'Checkout successful', orderId: order._id, totalAmount });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: 'Checkout failed', details: err.message });
    } finally {
        client.release();
    }
};