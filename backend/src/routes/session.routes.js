const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/session.controller');

// Route to create a new session
router.post ('/', sessionController.createSession);
router.patch('/:id/complete', sessionController.completeSession);

module.exports = router;