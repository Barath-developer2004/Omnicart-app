const { pool } = require('./src/config/postgres');
const cron = require('node-cron');

const startCartLockWorker = () => {
    console.log('🕒 Starting Background Worker to monitor expired Cart Locks...');

    // Run this function every 1 minute
    cron.schedule('* * * * *', async () => {
        try {
            const client = await pool.connect();
            await client.query('BEGIN');

            // 1. Find all expired cart locks
            const expiredLocks = await client.query(
                'SELECT id, product_id FROM cart_locks WHERE expires_at <= NOW()'
            );

            if (expiredLocks.rows.length > 0) {
                console.log(`⚠️ Found ${expiredLocks.rows.length} expired items. Returning to Public Inventory.`);

                // Release each lock: add stock back & delete lock row
                for (const lock of expiredLocks.rows) {
                    await client.query(
                        'UPDATE inventory SET stock_available = stock_available + 1 WHERE product_id = $1',
                        [lock.product_id]
                    );
                    await client.query(
                        'DELETE FROM cart_locks WHERE id = $1',
                        [lock.id]
                    );
                }
            }
            await client.query('COMMIT');
            client.release();
        } catch (error) {
            console.error('Task Runner Error:', error.message);
        }
    });
};

module.exports = startCartLockWorker;