const NoiseReading = require('../models/NoiseReading');
const { getRedis } = require('../config/redis');
const { getIO } = require('../services/websocket');
const logger = require('../config/logger');
const axios = require('axios');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

exports.getReadings = async (req, res) => {
  try {
    const { north, south, east, west, limit = 500 } = req.query;

    if (!north || !south || !east || !west) {
      return res.status(400).json({ error: 'Map bounds required (north, south, east, west)' });
    }

    const readings = await NoiseReading.find({
      location: {
        $geoWithin: {
          $box: [
            [parseFloat(west), parseFloat(south)],
            [parseFloat(east), parseFloat(north)],
          ],
        },
      },
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json(readings);
  } catch (err) {
    logger.error('Error fetching readings:', err);
    res.status(500).json({ error: 'Failed to fetch readings' });
  }
};

exports.getHeatmap = async (req, res) => {
  try {
    const { north, south, east, west, resolution = 50 } = req.query;

    // Try cache first
    const cacheKey = `heatmap:${north}:${south}:${east}:${west}:${resolution}`;
    try {
      const redis = getRedis();
      const cached = await redis.get(cacheKey);
      if (cached) return res.json(JSON.parse(cached));
    } catch (e) {
      // Redis unavailable, continue without cache
    }

    const readings = await NoiseReading.aggregate([
      {
        $match: {
          location: {
            $geoWithin: {
              $box: [
                [parseFloat(west), parseFloat(south)],
                [parseFloat(east), parseFloat(north)],
              ],
            },
          },
        },
      },
      {
        $group: {
          _id: {
            lat: {
              $multiply: [{ $round: [{ $divide: [{ $arrayElemAt: ['$location.coordinates', 1] }, 0.001] }, 0] }, 0.001],
            },
            lng: {
              $multiply: [{ $round: [{ $divide: [{ $arrayElemAt: ['$location.coordinates', 0] }, 0.001] }, 0] }, 0.001],
            },
          },
          avgNoise: { $avg: '$noiseLevel' },
          count: { $sum: 1 },
        },
      },
    ]);

    const heatmapData = readings.map((r) => ({
      lat: r._id.lat,
      lng: r._id.lng,
      intensity: r.avgNoise / 100,
    }));

    // Cache for 30 seconds
    try {
      const redis = getRedis();
      await redis.setex(cacheKey, 30, JSON.stringify(heatmapData));
    } catch (e) {
      // Redis unavailable
    }

    res.json(heatmapData);
  } catch (err) {
    logger.error('Error generating heatmap:', err);
    res.status(500).json({ error: 'Failed to generate heatmap' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const { north, south, east, west } = req.query;

    const stats = await NoiseReading.aggregate([
      {
        $match: {
          location: {
            $geoWithin: {
              $box: [
                [parseFloat(west), parseFloat(south)],
                [parseFloat(east), parseFloat(north)],
              ],
            },
          },
        },
      },
      {
        $group: {
          _id: null,
          average: { $avg: '$noiseLevel' },
          peak: { $max: '$noiseLevel' },
          min: { $min: '$noiseLevel' },
          readingCount: { $sum: 1 },
        },
      },
    ]);

    const sourceStats = await NoiseReading.aggregate([
      {
        $match: {
          location: {
            $geoWithin: {
              $box: [
                [parseFloat(west), parseFloat(south)],
                [parseFloat(east), parseFloat(north)],
              ],
            },
          },
        },
      },
      {
        $group: {
          _id: '$source',
          count: { $sum: 1 },
        },
      },
    ]);

    const bySource = {};
    sourceStats.forEach((s) => {
      bySource[s._id] = s.count;
    });

    res.json({
      ...(stats[0] || { average: 0, peak: 0, min: 0, readingCount: 0 }),
      bySource,
    });
  } catch (err) {
    logger.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
};

exports.submitReading = async (req, res) => {
  try {
    const { latitude, longitude, noiseLevel, source } = req.body;

    if (!latitude || !longitude || !noiseLevel) {
      return res.status(400).json({ error: 'latitude, longitude, and noiseLevel are required' });
    }

    const reading = new NoiseReading({
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      noiseLevel: parseFloat(noiseLevel),
      source: source || 'unknown',
      userId: req.userId,
      verified: false,
    });

    await reading.save();

    // Broadcast to connected clients
    const io = getIO();
    io.emit('noise:reading', {
      id: reading._id,
      location: reading.location,
      noiseLevel: reading.noiseLevel,
      source: reading.source,
      timestamp: reading.createdAt,
      verified: reading.verified,
    });

    // Check if alert threshold crossed
    const threshold = parseInt(process.env.NOISE_DANGER_THRESHOLD) || 85;
    if (reading.noiseLevel >= threshold) {
      const alert = {
        id: reading._id.toString(),
        type: 'danger',
        message: `High noise level detected: ${reading.noiseLevel} dB (${reading.source})`,
        location: [latitude, longitude],
        noiseLevel: reading.noiseLevel,
        timestamp: reading.createdAt,
        acknowledged: false,
      };
      io.emit('noise:alert', alert);
    }

    res.status(201).json(reading);
  } catch (err) {
    logger.error('Error submitting reading:', err);
    res.status(500).json({ error: 'Failed to submit reading' });
  }
};

exports.classifyAudio = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Audio file is required' });
    }

    // Forward to ML service
    const FormData = require('form-data');
    const formData = new FormData();
    formData.append('audio', req.file.buffer, {
      filename: 'recording.wav',
      contentType: req.file.mimetype,
    });

    const mlResponse = await axios.post(`${ML_SERVICE_URL}/classify`, formData, {
      headers: formData.getHeaders(),
      timeout: 10000,
    });

    res.json(mlResponse.data);
  } catch (err) {
    logger.error('Audio classification failed:', err);
    res.status(500).json({ error: 'Classification failed' });
  }
};
