const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    shippingAddress: { type: String, required: true },
    mobileNumber: { type: String, required: true },
    items: [{
        productId: { type: String, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
        name: { type: String, required: true }
    }],
    totalAmount: { type: Number, required: true },
    status: {
        type: String,
        default: 'Completed',
        enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Completed', 'Cancelled']
    },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);