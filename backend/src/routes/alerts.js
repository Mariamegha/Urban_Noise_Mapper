const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const alertController = require('../controllers/alertController');

router.get('/', auth, alertController.getAlerts);
router.patch('/:id/acknowledge', auth, alertController.acknowledgeAlert);
router.get('/subscriptions', auth, alertController.getSubscriptions);
router.post('/subscriptions', auth, alertController.subscribe);

module.exports = router;
