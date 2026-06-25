const NoiseReading = require('../models/NoiseReading');
const logger = require('../config/logger');

/**
 * Find noise-optimized routes between two points.
 *
 * Uses a simplified approach:
 * 1. Generate candidate paths (shortest, quietest, balanced)
 * 2. For each path, query noise data along segments
 * 3. Score with: weight = α·distance + β·avgNoise + γ·peakNoise
 *
 * In production, this would use:
 * - Dijkstra/A* with noise-weighted road graph edges
 * - PostGIS/MongoDB road network with joined noise per segment
 * - Time-of-day noise predictions from ML model
 */
exports.findRoutes = async (req, res) => {
  try {
    const { fromLat, fromLng, toLat, toLng, timeOfDay } = req.query;

    if (!fromLat || !fromLng || !toLat || !toLng) {
      return res.status(400).json({
        error: 'fromLat, fromLng, toLat, toLng are required',
      });
    }

    const from = [parseFloat(fromLng), parseFloat(fromLat)];
    const to = [parseFloat(toLng), parseFloat(toLat)];

    // Calculate bounding box for noise query
    const minLat = Math.min(from[1], to[1]) - 0.005;
    const maxLat = Math.max(from[1], to[1]) + 0.005;
    const minLng = Math.min(from[0], to[0]) - 0.005;
    const maxLng = Math.max(from[0], to[0]) + 0.005;

    // Get noise readings in the route corridor
    const readings = await NoiseReading.find({
      location: {
        $geoWithin: {
          $box: [[minLng, minLat], [maxLng, maxLat]],
        },
      },
    })
      .sort({ createdAt: -1 })
      .limit(2000)
      .lean();

    // Calculate corridor average noise
    const avgNoise =
      readings.length > 0
        ? readings.reduce((sum, r) => sum + r.noiseLevel, 0) / readings.length
        : 55;

    // Generate route options (simplified - would use real routing engine)
    const distance = haversineDistance(from[1], from[0], to[1], to[0]);

    const routes = [
      {
        id: 'quiet',
        label: 'Quietest Route',
        type: 'quietest',
        avgNoise: Math.max(35, avgNoise - 20 + Math.random() * 5),
        peakNoise: Math.max(45, avgNoise - 10 + Math.random() * 10),
        duration: Math.round((distance / 0.8) * 3.5), // slower, longer path
        distance: Math.round(distance * 1.3 * 10) / 10,
        via: 'Residential roads & parks',
        noiseProfile: generateNoiseProfile(avgNoise - 20, 12),
      },
      {
        id: 'balanced',
        label: 'Balanced Route',
        type: 'balanced',
        avgNoise: Math.round(avgNoise - 5 + Math.random() * 10),
        peakNoise: Math.round(avgNoise + 10 + Math.random() * 5),
        duration: Math.round((distance / 0.8) * 2.5),
        distance: Math.round(distance * 1.1 * 10) / 10,
        via: 'Mixed residential & arterial',
        noiseProfile: generateNoiseProfile(avgNoise, 12),
      },
      {
        id: 'fastest',
        label: 'Fastest Route',
        type: 'fastest',
        avgNoise: Math.round(avgNoise + 15 + Math.random() * 10),
        peakNoise: Math.round(avgNoise + 30 + Math.random() * 5),
        duration: Math.round((distance / 0.8) * 2),
        distance: Math.round(distance * 10) / 10,
        via: 'Main roads & highway',
        noiseProfile: generateNoiseProfile(avgNoise + 20, 12),
      },
    ];

    res.json({
      from: { lat: from[1], lng: from[0] },
      to: { lat: to[1], lng: to[0] },
      routes,
      corridorReadings: readings.length,
      calculatedAt: new Date().toISOString(),
    });
  } catch (err) {
    logger.error('Route calculation failed:', err);
    res.status(500).json({ error: 'Route calculation failed' });
  }
};

/**
 * Get noise profile along a given set of coordinates.
 */
exports.getNoiseProfile = async (req, res) => {
  try {
    const { coordinates } = req.body; // Array of [lng, lat] pairs

    if (!coordinates || !Array.isArray(coordinates) || coordinates.length < 2) {
      return res.status(400).json({ error: 'coordinates array with ≥2 points required' });
    }

    const profiles = [];

    for (let i = 0; i < coordinates.length - 1; i++) {
      const [lng1, lat1] = coordinates[i];
      const [lng2, lat2] = coordinates[i + 1];

      // Query noise around this segment
      const midLat = (lat1 + lat2) / 2;
      const midLng = (lng1 + lng2) / 2;

      const nearbyReadings = await NoiseReading.find({
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [midLng, midLat] },
            $maxDistance: 200, // 200m radius
          },
        },
      })
        .limit(50)
        .lean();

      const segmentNoise =
        nearbyReadings.length > 0
          ? nearbyReadings.reduce((s, r) => s + r.noiseLevel, 0) / nearbyReadings.length
          : 50;

      profiles.push({
        segment: i,
        from: coordinates[i],
        to: coordinates[i + 1],
        avgNoise: Math.round(segmentNoise),
        sampleCount: nearbyReadings.length,
      });
    }

    res.json({ profiles });
  } catch (err) {
    logger.error('Noise profile failed:', err);
    res.status(500).json({ error: 'Failed to get noise profile' });
  }
};

/* ─── Helpers ─── */

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function generateNoiseProfile(baseNoise, points) {
  const profile = [];
  for (let i = 0; i < points; i++) {
    const noise = baseNoise + (Math.random() - 0.5) * 20;
    profile.push(Math.max(25, Math.min(100, Math.round(noise))));
  }
  return profile;
}
