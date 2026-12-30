const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authenticateToken = require('../middlewares/auth.middleware');

// Register route
router.post('/register', authController.registerUser);
router.post('/login', authController.loginUser);
router.get('/me', authenticateToken, (req, res) => {
    res.status(200).json({
        message: 'User profile fetched successfully',
        user: {
            id: req.user._id,
            username: req.user.username,
            email: req.user.email
        }
    });
});

module.exports = router;