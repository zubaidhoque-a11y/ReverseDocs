const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/auth.routes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const guideRoutes = require('./routes/guide.routes');
const sessionRoutes = require('./routes/session.routes');
const eventRoutes = require('./routes/event.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const suggestionRoutes = require('./routes/suggestion.routes');


const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'ReverseDocs API is running'
    });
});

const ensureDatabaseConnection = async (req, res, next) => {
    try {
        await require('./db/db')();
    } catch {
        return res.status(503).json({
            success: false,
            message: 'Database connection unavailable. Please try again later.'
        });
    }

    return next();
};

// API routes
app.use('/api/auth', ensureDatabaseConnection, authRoutes);
app.use('/api/guides', ensureDatabaseConnection, guideRoutes);
app.use('/api/sessions', ensureDatabaseConnection, sessionRoutes);
app.use('/api/events', ensureDatabaseConnection, eventRoutes);
app.use("/api/analytics", ensureDatabaseConnection, analyticsRoutes);
app.use("/api/guides", ensureDatabaseConnection, suggestionRoutes);

// 404 middleware
app.use(notFound);

// Global error handling middleware
app.use(errorHandler);

module.exports = app;