const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

function logUnexpectedError(action, error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error(`${action} failed (${errorName}).`);
}

async function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({
            message: 'Access denied. No token provided.'
        });
    }

    if (typeof authHeader !== 'string' || !/^Bearer\s+\S+$/i.test(authHeader)) {
        return res.status(401).json({
            message: 'Access denied. Invalid or expired token.'
        });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        logUnexpectedError('Token authentication', new Error('ConfigurationError'));
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }

    let decoded;
    try {
        decoded = jwt.verify(authHeader.replace(/^Bearer\s+/i, ''), jwtSecret);
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({
                message: 'Access denied. Invalid or expired token.'
            });
        }

        logUnexpectedError('Token verification', error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }

    const userId = decoded && typeof decoded === 'object' && !Array.isArray(decoded)
        ? decoded.userId
        : null;

    if (typeof userId !== 'string' ||
        !/^[a-f\d]{24}$/i.test(userId) ||
        !mongoose.Types.ObjectId.isValid(userId)) {
        return res.status(401).json({
            message: 'Access denied. Invalid or expired token.'
        });
    }

    let user;
    try {
        user = await User.findById(userId);
    } catch (error) {
        logUnexpectedError('Authenticated user lookup', error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }

    if (!user) {
        return res.status(401).json({
            message: 'Access denied. User not found.'
        });
    }

    req.user = user;
    return next();
}

module.exports = authenticateToken;