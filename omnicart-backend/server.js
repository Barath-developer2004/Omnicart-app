require('dotenv').config();
const express = require('express');
const cors = require('cors');

const connectMongo = require('./src/config/mongo');
const { connectPostgres } = require('./src/config/postgres');

// 1. Import our API Routes
const userRoutes = require('./src/routes/userRoutes');
const productRoutes = require('./src/routes/productRoutes');
const cartRoutes = require('./src/routes/cartRoutes');
const orderRoutes = require('./src/routes/orderRoutes');

// 2. Import our Background Worker (Cron Job)
const startCartLockWorker = require('./cron-worker');

const app = express();

// Middleware
app.use(express.json());

// CORS — allow localhost in dev, deployed frontend URL in prod
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    process.env.FRONTEND_URL, // e.g. https://your-app.vercel.app
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // Allow requests with no origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error(`CORS policy: origin ${origin} not allowed`));
    },
    credentials: true,
}));

// 3. Mount the API Routes
app.get('/', (req, res) => {
    res.send('OmniCart Backend is up and running!');
});

app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);

// Start Server & Connect to Databases
const startServer = async () => {
    console.log('Starting OmniCart Backend...');
    
    // Polyglot Connection: Connect to both databases simultaneously
    await connectMongo();
    await connectPostgres();

    // Start the background cron job for cart locks
    startCartLockWorker();

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
        console.log(`🚀 Server running on port ${PORT}`);
    });
};

startServer();