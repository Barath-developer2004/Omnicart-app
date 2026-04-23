const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/postgres');

// 1. Register User
exports.register = async (req, res) => {
    const { name, mobile, address, email, password, role } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (name, mobile, address, email, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, role',
            [name, mobile, address, email, hashedPassword, role || 'customer']
        );
        res.status(201).json({ message: 'User created securely in PostgreSQL', user: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: 'Database error', details: err.message });
    }
};

// 2. Login
exports.login = async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });

        const user = result.rows[0];
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) return res.status(401).json({ error: 'Invalid password' });

        const token = jwt.sign({
            id: user.id,
            email: user.email,
            name: user.name,
            address: user.address,
            mobile: user.mobile,
            role: user.role
        }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({ message: 'Login successful', token, user: { email: user.email, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
};

// 3. Admin: Get all users
exports.getAllUsers = async (req, res) => {
    try {
        const result = await pool.query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
};

// 4. Admin: Update role
exports.updateUserRole = async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;
    if(!['admin', 'customer'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
    try {
        const result = await pool.query('UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, role', [role, id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
        res.json({ message: 'Role updated successfully', user: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
};

// 5. Admin Deletes User
exports.deleteUser = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
        res.json({ message: `User ${id} deleted successfully by Admin.` });
    } catch (err) {
        res.status(500).json({ error: 'Database error' });
    }
};

// 6. User updates their own profile
exports.updateProfile = async (req, res) => {
    const userId = req.user.id;
    const { name, email, password } = req.body;
    try {
        let query, params;
        if (password) {
            const hashedPassword = await bcrypt.hash(password, 10);
            query = 'UPDATE users SET name=$1, email=$2, password_hash=$3 WHERE id=$4 RETURNING id, name, email, role, mobile, address';
            params = [name, email, hashedPassword, userId];
        } else {
            query = 'UPDATE users SET name=$1, email=$2 WHERE id=$3 RETURNING id, name, email, role, mobile, address';
            params = [name, email, userId];
        }
        const result = await pool.query(query, params);
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
        const user = result.rows[0];
        // Issue a fresh token with updated claims
        const token = jwt.sign(
            { id: user.id, email: user.email, name: user.name, address: user.address, mobile: user.mobile, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        res.json({ message: 'Profile updated successfully', token });
    } catch (err) {
        res.status(500).json({ error: 'Database error', details: err.message });
    }
};
