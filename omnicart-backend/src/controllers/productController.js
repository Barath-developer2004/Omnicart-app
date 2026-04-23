const Product = require('../models/Product');
const { pool } = require('../config/postgres');

// 1. Admin adds a new product
exports.createProduct = async (req, res) => {
    // We pull standard form data out of the request body
    const { name, description, price, category, imageUrl, dynamic_attributes, initial_stock } = req.body;
    
    // AWS Pipeline Result: If the user uploaded a real file, Multer caught it, 
    // pushed it to your AWS Bucket, and attached `.file.location` (The public AWS URL)
    let finalImageUrl = imageUrl; // Default to their manually typed URL string if they used one
    if (req.file && req.file.location) {
        finalImageUrl = req.file.location; // OVERRIDE! Use the blazing fast Amazon S3 Link instead
    }

    try {
        // Parse dynamic_attributes if it came as a stringifiable JSON due to FormData encoding
        let parsedAttributes = dynamic_attributes;
        if (typeof dynamic_attributes === 'string') {
            try { parsedAttributes = JSON.parse(dynamic_attributes); } catch (e) {}
        }

        const newProduct = new Product({ 
            name, 
            description, 
            price: Number(price), 
            category, 
            imageUrl: finalImageUrl, 
            dynamic_attributes: parsedAttributes 
        });
        const savedProduct = await newProduct.save();

        await pool.query(
            'INSERT INTO inventory (product_id, stock_available) VALUES ($1, $2)',
            [savedProduct._id.toString(), initial_stock ? parseInt(initial_stock) : 0]
        );

        res.status(201).json({ message: 'Product created with AWS S3 image!', product: savedProduct });
    } catch (err) {
        res.status(500).json({ error: 'Failed to create product or upload', details: err.message });
    }
};

// 2. Users view all products
exports.getAllProducts = async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice } = req.query;
        let query = {};
        
        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }
        if (category) {
            query.category = { $regex: new RegExp(`^${category}$`, 'i') };
        }
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = Number(minPrice);
            if (maxPrice) query.price.$lte = Number(maxPrice);
        }

        const products = await Product.find(query).sort({ createdAt: -1 });
        res.json(products);
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch products' });
    }
};

// 3. User views a single product & checks live stock
exports.getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ error: 'Product not found' });
        
        // Fetch strict live stock from Postgres 
        const stockQuery = await pool.query('SELECT stock_available FROM inventory WHERE product_id = $1', [product._id.toString()]);
        const stock_available = stockQuery.rows.length ? stockQuery.rows[0].stock_available : 0;
        
        res.json({ ...product.toObject(), stock_available });
    } catch (err) {
        res.status(500).json({ error: 'Error fetching product', details: err.message });
    }
};

// 4. User adds a product review (Stored in MongoDB)
exports.addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const productId = req.params.id;
        const userId = req.user.id; // From Postgres JWT
        
        // Let's get their email/name efficiently from Postgres to store in the Mongo review string
        const userQuery = await pool.query('SELECT email FROM users WHERE id = $1', [userId]);
        const userName = userQuery.rows[0].email.split('@')[0]; // Quick name grab
        
        // Write the review directly to the MongoDB Array
        const updatedProduct = await Product.findByIdAndUpdate(
            productId,
            { $push: { reviews: { userId, userName, rating, comment, createdAt: new Date() } } },
            { new: true }
        );
        
        res.status(201).json({ message: 'Review added successfully', product: updatedProduct });
    } catch (err) {
        res.status(500).json({ error: 'Failed to add review', details: err.message });
    }
};

// 5. Admin deletes a product
exports.deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).json({ error: 'Product not found' });
        
        await Product.findByIdAndDelete(req.params.id);
        // Also delete from Postgres inventory
        await pool.query('DELETE FROM inventory WHERE product_id = $1', [req.params.id]);
        
        res.json({ message: 'Product deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: 'Failed to delete product', details: err.message });
    }
};

// 6. Admin updates a product
exports.updateProduct = async (req, res) => {
    try {
        const { name, description, price, category, imageUrl, initial_stock } = req.body;
        
        // Find and update product in MongoDB
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            { name, description, price, category, imageUrl },
            { new: true }
        );
        
        if (!updatedProduct) return res.status(404).json({ error: 'Product not found' });
        
        // Update stock in PostgreSQL if provided
        if (initial_stock !== undefined && initial_stock !== '') {
            const stockCheck = await pool.query('SELECT stock_available FROM inventory WHERE product_id = $1', [req.params.id]);
            
            if (stockCheck.rows.length === 0) {
                await pool.query('INSERT INTO inventory (product_id, stock_available) VALUES ($1, $2)', [req.params.id, initial_stock]);
            } else {
                await pool.query('UPDATE inventory SET stock_available = $1 WHERE product_id = $2', [initial_stock, req.params.id]);
            }
        }
        
        res.json({ message: 'Product updated successfully', product: updatedProduct });
    } catch (err) {
        res.status(500).json({ error: 'Failed to update product', details: err.message });
    }
};
