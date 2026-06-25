const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middleware/auth');
const routeController = require('../controllers/routeController');

// Calculate quiet routes between two points
router.get('/find', optionalAuth, routeController.findRoutes);

// Get noise profile for a specific route/path
router.post('/noise-profile', optionalAuth, routeController.getNoiseProfile);

module.exports = router;
