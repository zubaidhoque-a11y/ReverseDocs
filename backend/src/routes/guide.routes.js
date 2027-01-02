const express = require('express');
const router = express.Router();

const guideController = require('../controllers/guide.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// Create a new guide
router.post('/', authMiddleware, guideController.createGuide);

// Get logged-in user's guides
router.get('/my-guides', authMiddleware, guideController.getMyGuides);

// Update a guide owned by the logged-in user
router.put('/:id', authMiddleware, guideController.updateGuide);

// Get a public guide by slug
router.get('/:slug', guideController.getGuideBySlug);

module.exports = router;