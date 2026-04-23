const { S3Client } = require('@aws-sdk/client-s3');
const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');
require('dotenv').config();

// 1. Initialize the AWS S3 Connection Pipeline
// This tells our server how to log into your upcoming AWS Account
const s3 = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'DUMMY_KEY_UNTIL_SETUP',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'DUMMY_SECRET_UNTIL_SETUP',
    }
});

// 2. Configure the Multer Interceptor
// When the frontend fires an image file to our API, Multer catches it mid-air
const upload = multer({
    storage: multerS3({
        s3: s3,
        bucket: process.env.AWS_S3_BUCKET_NAME || 'omnicart-product-images-bucket',
        // Optional: you can set acl to 'public-read' if your bucket supports it, 
        // but default private is often safer, and we return the URL.
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: function (req, file, cb) {
            // Generate a totally unique ID for every single image so "shirt.jpg" never overwrites another "shirt.jpg"
            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
            cb(null, 'products/' + file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // Stop mammoth 50MB files (Limit is 5MB)
    fileFilter: (req, file, cb) => {
        // Enforce strict security: Only allow pure visual image files (No secret .exe viruses)
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Stop! Only real image files (.jpg, .png, .webp) are allowed!'), false);
        }
    }
});

module.exports = upload;