const express = require('express');
const router = express.Router();
const multer = require('multer');
const { auth, optionalAuth } = require('../middleware/auth');
const communityController = require('../controllers/communityController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

// Submit a noise report
router.post('/reports', auth, upload.single('audio'), communityController.submitReport);

// Get nearby reports
router.get('/reports/nearby', optionalAuth, communityController.getNearbyReports);

// Vote on a report
router.post('/reports/:id/vote', auth, communityController.voteReport);

// Flag a report
router.post('/reports/:id/flag', auth, communityController.flagReport);

// Leaderboard
router.get('/leaderboard', communityController.getLeaderboard);

module.exports = router;
