const express = require('express');
const router = express.Router();
const suggestionController = require('../controllers/suggestion.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.get('/:id/suggestions', authMiddleware, suggestionController.getSuggestions);
router.post('/:id/suggest', authMiddleware, suggestionController.createSuggestion);
router.patch('/suggestion/:id', authMiddleware, suggestionController.updateSuggestion);

module.exports = router;
