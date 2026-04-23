const { Pool } = require('pg');

const pool = new Pool({
    connectionString: process.env.PG_CONNECTION_STRING,
    ssl: {
        rejectUnauthorized: false
    }
});

// Added this error handler to prevent ECONNRESET from crashing the Node.js server
pool.on('error', (err, client) => {
    console.error('Unexpected error on idle client (PostgreSQL connection dropped):', err);
});

const connectPostgres = async () => {
    try {
        const client = await pool.connect();
        console.log('✅ PostgreSQL Connected (Transactions & Users Ready)');
        
        // Auto-create tables if they don't exist
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255),
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                mobile VARCHAR(20),
                address TEXT,
                role VARCHAR(50) DEFAULT 'customer',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            
            CREATE TABLE IF NOT EXISTS inventory (
                product_id VARCHAR(255) PRIMARY KEY,
                stock_available INT NOT NULL CHECK (stock_available >= 0)
            );
            
            CREATE TABLE IF NOT EXISTS cart_locks (
                id SERIAL PRIMARY KEY,
                user_id INT REFERENCES users(id) ON DELETE CASCADE,
                product_id VARCHAR(255) NOT NULL,
                expires_at TIMESTAMP NOT NULL
            );
        `);
        console.log('✅ PostgreSQL Tables Verified');
    } catch (error) {
        console.error('❌ PostgreSQL Connection Failed:', error.message);
        process.exit(1);
    }
};

module.exports = { pool, connectPostgres };