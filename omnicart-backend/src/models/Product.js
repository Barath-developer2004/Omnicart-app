const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    imageUrl: { type: String },
    dynamic_attributes: { type: mongoose.Schema.Types.Mixed },
    ai_embedding: { type: [Number], default: [] },
    
    // Support for user reviews directly in the MongoDB Document
    reviews: [{
        userId: { type: Number }, // Refers to PostgreSQL User ID
        userName: { type: String },
        rating: { type: Number, min: 1, max: 5 },
        comment: { type: String },
        createdAt: { type: Date, default: Date.now }
    }],
    
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Product', productSchema);
