const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));
app.use(express.static('public'));

// MySQL Database Connection
const db = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'user_registration'
});

db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

// Ensure uploads folder exists
const fs = require('fs');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR);

// Configure File Upload with Multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'));
        }
    }
});

// POST Route: Submit Form Data
app.post('/api/user/submit', upload.single('avatar'), (req, res) => {
    const { name, surname, email, phone, country, message, subscribe, terms } = req.body;
    const avatarPath = req.file ? req.file.filename : null;

    // Validation
    if (!name || !surname || !email || !terms) {
        return res.status(400).json({
            success: false,
            message: 'Required fields are missing'
        });
    }

    // SQL Query to Insert Data
    const sql = `
        INSERT INTO users (name, surname, email, phone, country, message, avatar_path, subscribe, terms_accepted)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
        name,
        surname,
        email,
        phone || null,
        country || null,
        message || null,
        avatarPath,
        subscribe === 'yes' ? 1 : 0,
        terms === 'accepted' ? 1 : 0
    ];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error('Database error:', err);

            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Failed to save data to database'
            });
        }

        res.status(201).json({
            success: true,
            message: 'User registered successfully!',
            data: {
                id: result.insertId,
                name,
                surname,
                email,
                avatarPath
            },
            timestamp: new Date().toISOString()
        });
    });
});

// GET Route: Retrieve All Users
app.get('/api/users', (req, res) => {
    const sql = 'SELECT * FROM users ORDER BY created_at DESC';

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({
                success: false,
                message: 'Failed to retrieve users'
            });
        }

        res.json({
            success: true,
            count: results.length,
            data: results
        });
    });
});

// GET Route: Retrieve Single User by ID
app.get('/api/users/:id', (req, res) => {
    const sql = 'SELECT * FROM users WHERE id = ?';

    db.query(sql, [req.params.id], (err, results) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Database error'
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            data: results[0]
        });
    });
});

// DELETE Route: Delete User
app.delete('/api/users/:id', (req, res) => {
    const sql = 'DELETE FROM users WHERE id = ?';

    db.query(sql, [req.params.id], (err, result) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Failed to delete user'
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
