/**
 * Alert engine for noise exposure monitoring.
 * Evaluates alert rules and triggers notifications.
 *
 * Rules based on:
 * - WHO Environmental Noise Guidelines (2018)
 * - NIOSH Recommended Exposure Limit (REL): 85 dBA TWA for 8 hours
 * - Instantaneous threshold crossings
 * - Cumulative dose calculations
 */
const cron = require('node-cron');
const NoiseReading = require('../models/NoiseReading');
const User = require('../models/User');
const logger = require('../config/logger');

// Alert thresholds
const THRESHOLDS = {
  DANGER: parseInt(process.env.NOISE_DANGER_THRESHOLD) || 85,
  WARNING: parseInt(process.env.NOISE_WARNING_THRESHOLD) || 70,
  PROLONGED_DURATION_MS: 60 * 60 * 1000, // 1 hour
  SPIKE_INCREASE_DB: 20, // 20dB increase in 5 minutes
};

let io = null;

/**
 * Initialize the alert engine with Socket.IO instance.
 */
function initialize(socketIO) {
  io = socketIO;

  // Check for prolonged exposure every 30 seconds
  cron.schedule('*/30 * * * * *', () => {
    checkProlongedExposure();
  });

  // Check for area spikes every minute
  cron.schedule('* * * * *', () => {
    checkAreaSpikes();
  });

  logger.info('Alert engine initialized');
}

/**
 * Evaluate a new reading against alert rules.
 * Called when a new noise reading is submitted.
 */
async function evaluateReading(reading) {
  const alerts = [];

  // Rule 1: Instantaneous danger threshold
  if (reading.noiseLevel >= THRESHOLDS.DANGER) {
    alerts.push({
      type: 'danger',
      title: 'HIGH NOISE EXPOSURE WARNING',
      message: `Dangerous noise level detected: ${reading.noiseLevel} dB`,
      noiseLevel: reading.noiseLevel,
      source: reading.source,
      location: reading.location,
    });
  }

  // Rule 2: Warning threshold
  else if (reading.noiseLevel >= THRESHOLDS.WARNING) {
    alerts.push({
      type: 'warning',
      title: 'Moderate noise spike',
      message: `Elevated noise level: ${reading.noiseLevel} dB`,
      noiseLevel: reading.noiseLevel,
      source: reading.source,
      location: reading.location,
    });
  }

  // Broadcast alerts
  for (const alert of alerts) {
    broadcastAlert(alert, reading.location.coordinates);
  }

  return alerts;
}

/**
 * Check for prolonged exposure in monitored areas.
 */
async function checkProlongedExposure() {
  try {
    const cutoff = new Date(Date.now() - THRESHOLDS.PROLONGED_DURATION_MS);

    // Find areas with sustained high noise
    const hotspots = await NoiseReading.aggregate([
      {
        $match: {
          createdAt: { $gte: cutoff },
          noiseLevel: { $gte: THRESHOLDS.WARNING },
        },
      },
      {
        $group: {
          _id: {
            // Grid cell (~100m)
            lat: { $round: [{ $arrayElemAt: ['$location.coordinates', 1] }, 3] },
            lng: { $round: [{ $arrayElemAt: ['$location.coordinates', 0] }, 3] },
          },
          avgNoise: { $avg: '$noiseLevel' },
          count: { $sum: 1 },
          firstSeen: { $min: '$createdAt' },
          lastSeen: { $max: '$createdAt' },
        },
      },
      {
        $addFields: {
          duration: { $subtract: ['$lastSeen', '$firstSeen'] },
        },
      },
      {
        $match: {
          count: { $gte: 5 },
          avgNoise: { $gte: THRESHOLDS.WARNING },
        },
      },
    ]);

    for (const hotspot of hotspots) {
      broadcastAlert(
        {
          type: 'warning',
          title: 'Prolonged noise exposure',
          message: `Area sustained ${Math.round(hotspot.avgNoise)} dB for extended period`,
          noiseLevel: Math.round(hotspot.avgNoise),
        },
        [hotspot._id.lng, hotspot._id.lat]
      );
    }
  } catch (err) {
    logger.error('Prolonged exposure check failed:', err);
  }
}

/**
 * Check for sudden noise spikes in areas.
 */
async function checkAreaSpikes() {
  try {
    const now = new Date();
    const fiveMinAgo = new Date(now - 5 * 60 * 1000);
    const tenMinAgo = new Date(now - 10 * 60 * 1000);

    // Compare last 5 min average to previous 5 min
    const recent = await NoiseReading.aggregate([
      { $match: { createdAt: { $gte: fiveMinAgo } } },
      {
        $group: {
          _id: null,
          avgNoise: { $avg: '$noiseLevel' },
        },
      },
    ]);

    const previous = await NoiseReading.aggregate([
      { $match: { createdAt: { $gte: tenMinAgo, $lt: fiveMinAgo } } },
      {
        $group: {
          _id: null,
          avgNoise: { $avg: '$noiseLevel' },
        },
      },
    ]);

    if (recent.length && previous.length) {
      const spike = recent[0].avgNoise - previous[0].avgNoise;
      if (spike >= THRESHOLDS.SPIKE_INCREASE_DB) {
        logger.warn(`Noise spike detected: +${spike.toFixed(1)} dB`);
      }
    }
  } catch (err) {
    logger.error('Spike check failed:', err);
  }
}

/**
 * Broadcast alert to nearby users via WebSocket.
 */
function broadcastAlert(alert, coordinates) {
  if (!io) return;

  const payload = {
    id: `alert-${Date.now()}`,
    ...alert,
    location: coordinates,
    timestamp: new Date().toISOString(),
    acknowledged: false,
  };

  io.emit('noise:alert', payload);
}

/**
 * Calculate cumulative noise dose for a user.
 * L_eq = 10 * log10( (1/N) * Σ 10^(Li/10) )
 */
function calculateDose(samples, durationHours) {
  if (samples.length === 0) return { leq: 0, dose: 0 };

  let sumPower = 0;
  for (const sample of samples) {
    sumPower += Math.pow(10, sample / 10);
  }
  const leq = 10 * Math.log10(sumPower / samples.length);

  // NIOSH dose
  const allowedHours = 8 / Math.pow(2, (leq - 85) / 3);
  const dose = (durationHours / allowedHours) * 100;

  return {
    leq: Math.round(leq * 10) / 10,
    dose: Math.max(0, Math.round(dose * 10) / 10),
  };
}

module.exports = {
  initialize,
  evaluateReading,
  calculateDose,
  THRESHOLDS,
};
