const User = require('../models/User');
const logger = require('../config/logger');

exports.getAlerts = async (req, res) => {
  try {
    // In a full implementation, alerts would be stored in their own collection
    // For now, return recent high-noise readings as alerts
    const NoiseReading = require('../models/NoiseReading');
    const threshold = parseInt(process.env.NOISE_DANGER_THRESHOLD) || 85;

    const alerts = await NoiseReading.find({
      noiseLevel: { $gte: threshold },
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json(
      alerts.map((a) => ({
        id: a._id,
        type: a.noiseLevel >= 95 ? 'danger' : 'warning',
        message: `${a.noiseLevel} dB from ${a.source}`,
        location: a.location.coordinates,
        noiseLevel: a.noiseLevel,
        timestamp: a.createdAt,
        acknowledged: false,
      }))
    );
  } catch (err) {
    logger.error('Error fetching alerts:', err);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
};

exports.acknowledgeAlert = async (req, res) => {
  try {
    // In production, update alert status in DB
    res.json({ success: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to acknowledge alert' });
  }
};

exports.getSubscriptions = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    res.json(user?.alertSubscriptions || []);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get subscriptions' });
  }
};

exports.subscribe = async (req, res) => {
  try {
    const { area, threshold } = req.body;
    const user = await User.findById(req.userId);

    user.alertSubscriptions.push({ bounds: area, threshold });
    await user.save();

    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to subscribe' });
  }
};
