const express = require("express");
const router = express.Router();
const analyticsController = require("../controllers/analytics.controller");
const authMiddleware = require("../middlewares/auth.middleware");

// Route to get analytics for a specific guide
router.get("/:id/stats", authMiddleware, analyticsController.getAnalytics);

module.exports = router;