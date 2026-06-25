const express = require('express');
const router = express.Router();
const multer = require('multer');
const { auth, optionalAuth } = require('../middleware/auth');
const noiseController = require('../controllers/noiseController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'), false);
    }
  },
});

// Get noise readings within bounds
router.get('/readings', optionalAuth, noiseController.getReadings);

// Get heatmap data
router.get('/heatmap', noiseController.getHeatmap);

// Get area statistics
router.get('/stats', noiseController.getStats);

// Submit a new noise reading
router.post('/readings', auth, upload.single('audio'), noiseController.submitReading);

// Classify audio
router.post('/classify', auth, upload.single('audio'), noiseController.classifyAudio);

module.exports = router;
