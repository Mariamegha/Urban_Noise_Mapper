/**
 * Noise data aggregation service.
 * Handles time-series aggregation, heatmap generation, and decay calculations.
 */
const NoiseReading = require('../models/NoiseReading');
const { getRedis } = require('../config/redis');
const logger = require('../config/logger');

const DECAY_HALF_LIFE_HOURS = 6; // Older readings lose weight over 6 hours

/**
 * Aggregate noise readings within a bounding box by time window.
 */
async function aggregateByHour(bounds, startTime, endTime) {
  const readings = await NoiseReading.aggregate([
    {
      $match: {
        location: {
          $geoWithin: {
            $box: [
              [bounds.west, bounds.south],
              [bounds.east, bounds.north],
            ],
          },
        },
        createdAt: { $gte: new Date(startTime), $lte: new Date(endTime) },
      },
    },
    {
      $group: {
        _id: { $hour: '$createdAt' },
        avgNoise: { $avg: '$noiseLevel' },
        maxNoise: { $max: '$noiseLevel' },
        minNoise: { $min: '$noiseLevel' },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return readings.map((r) => ({
    hour: r._id,
    avgNoise: Math.round(r.avgNoise * 10) / 10,
    maxNoise: r.maxNoise,
    minNoise: r.minNoise,
    count: r.count,
  }));
}

/**
 * Generate weighted heatmap data with temporal decay.
 * Newer readings have more weight than older ones.
 */
async function generateWeightedHeatmap(bounds, resolution = 50) {
  const now = Date.now();
  const cutoff = new Date(now - 24 * 60 * 60 * 1000); // last 24h

  const readings = await NoiseReading.find({
    location: {
      $geoWithin: {
        $box: [
          [bounds.west, bounds.south],
          [bounds.east, bounds.north],
        ],
      },
    },
    createdAt: { $gte: cutoff },
  })
    .select('location noiseLevel createdAt')
    .lean();

  // Apply temporal decay weights
  const weighted = readings.map((r) => {
    const ageHours = (now - new Date(r.createdAt).getTime()) / (1000 * 60 * 60);
    const weight = Math.pow(0.5, ageHours / DECAY_HALF_LIFE_HOURS);

    return {
      lat: r.location.coordinates[1],
      lng: r.location.coordinates[0],
      intensity: (r.noiseLevel / 100) * weight,
      rawDb: r.noiseLevel,
      weight,
    };
  });

  return weighted;
}

/**
 * Get source distribution for an area.
 */
async function getSourceDistribution(bounds, timeRange = 24) {
  const cutoff = new Date(Date.now() - timeRange * 60 * 60 * 1000);

  const distribution = await NoiseReading.aggregate([
    {
      $match: {
        location: {
          $geoWithin: {
            $box: [
              [bounds.west, bounds.south],
              [bounds.east, bounds.north],
            ],
          },
        },
        createdAt: { $gte: cutoff },
      },
    },
    {
      $group: {
        _id: '$source',
        count: { $sum: 1 },
        avgNoise: { $avg: '$noiseLevel' },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const total = distribution.reduce((sum, d) => sum + d.count, 0);

  return distribution.map((d) => ({
    source: d._id,
    count: d.count,
    percentage: total > 0 ? Math.round((d.count / total) * 100) : 0,
    avgNoise: Math.round(d.avgNoise * 10) / 10,
  }));
}

/**
 * Calculate area statistics with caching.
 */
async function getAreaStats(bounds) {
  const cacheKey = `stats:${bounds.north}:${bounds.south}:${bounds.east}:${bounds.west}`;

  try {
    const redis = getRedis();
    const cached = await redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
  } catch (e) {
    // Redis not available
  }

  const hourlyData = await aggregateByHour(
    bounds,
    new Date(Date.now() - 24 * 60 * 60 * 1000),
    new Date()
  );

  const sourceData = await getSourceDistribution(bounds);

  const stats = {
    hourly: hourlyData,
    sources: sourceData,
    generatedAt: new Date().toISOString(),
  };

  try {
    const redis = getRedis();
    await redis.setex(cacheKey, 60, JSON.stringify(stats)); // Cache 60s
  } catch (e) {
    // Redis not available
  }

  return stats;
}

module.exports = {
  aggregateByHour,
  generateWeightedHeatmap,
  getSourceDistribution,
  getAreaStats,
};
