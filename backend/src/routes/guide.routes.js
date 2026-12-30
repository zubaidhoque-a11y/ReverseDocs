const express = require('express');
const router = express.Router();
const guideController = require('../controllers/guide.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// Route to create a new guide
router.post('/', authMiddleware, guideController.createGuide);

// Route to get a guide by slug
router.get('/:slug', guideController.getGuideBySlug);

module.exports = router;