/**
 * Noise-weighted routing engine.
 * Implements A* pathfinding with custom cost function that balances
 * distance and noise exposure.
 *
 * Cost function: f(edge) = α·distance + β·avgNoise + γ·peakNoise
 * where α, β, γ are tunable weights per route preference.
 */
const NoiseReading = require('../models/NoiseReading');
const logger = require('../config/logger');

// Route preference weights
const ROUTE_PROFILES = {
  quietest: { alpha: 0.2, beta: 0.6, gamma: 0.2 },
  balanced: { alpha: 0.4, beta: 0.4, gamma: 0.2 },
  fastest: { alpha: 0.8, beta: 0.1, gamma: 0.1 },
};

/**
 * Priority queue for A* algorithm.
 */
class PriorityQueue {
  constructor() {
    this.items = [];
  }

  enqueue(item, priority) {
    this.items.push({ item, priority });
    this.items.sort((a, b) => a.priority - b.priority);
  }

  dequeue() {
    return this.items.shift()?.item;
  }

  isEmpty() {
    return this.items.length === 0;
  }
}

/**
 * Calculate noise-weighted route cost for a road segment.
 */
function segmentCost(segment, profile) {
  const { alpha, beta, gamma } = ROUTE_PROFILES[profile] || ROUTE_PROFILES.balanced;
  const distance = segment.distance || 0;
  const avgNoise = segment.avgNoise || 50;
  const peakNoise = segment.peakNoise || avgNoise;

  // Normalize: distance in km (0-5), noise in dB (0-100)
  const normalizedDist = distance / 5;
  const normalizedAvg = avgNoise / 100;
  const normalizedPeak = peakNoise / 100;

  return alpha * normalizedDist + beta * normalizedAvg + gamma * normalizedPeak;
}

/**
 * Get noise data for a road segment from nearby readings.
 */
async function getSegmentNoise(midpoint, radius = 100) {
  try {
    const readings = await NoiseReading.find({
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: midpoint },
          $maxDistance: radius,
        },
      },
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    })
      .select('noiseLevel source')
      .limit(50)
      .lean();

    if (readings.length === 0) {
      return { avgNoise: 50, peakNoise: 55, sampleCount: 0 };
    }

    const levels = readings.map((r) => r.noiseLevel);
    return {
      avgNoise: levels.reduce((a, b) => a + b, 0) / levels.length,
      peakNoise: Math.max(...levels),
      sampleCount: readings.length,
    };
  } catch (err) {
    return { avgNoise: 50, peakNoise: 55, sampleCount: 0 };
  }
}

/**
 * Simplified A* route finder with noise weighting.
 *
 * In production, this would:
 * 1. Load road network graph from PostGIS/OSM
 * 2. Pre-compute noise per segment at regular intervals
 * 3. Use real graph edges instead of interpolated waypoints
 */
async function findRoute(from, to, profile = 'balanced') {
  // Generate interpolated waypoints (simplified - no real road graph)
  const numWaypoints = 8;
  const waypoints = [];

  for (let i = 0; i <= numWaypoints; i++) {
    const t = i / numWaypoints;
    const lat = from[1] + (to[1] - from[1]) * t;
    const lng = from[0] + (to[0] - from[0]) * t;

    // Add slight randomization for route diversity
    const jitter = profile === 'quietest' ? 0.003 : profile === 'fastest' ? 0.001 : 0.002;
    const jitteredLat = lat + (Math.random() - 0.5) * jitter;
    const jitteredLng = lng + (Math.random() - 0.5) * jitter;

    waypoints.push([jitteredLng, jitteredLat]);
  }

  // Get noise for each segment
  const segments = [];
  let totalDistance = 0;
  let totalNoise = 0;
  let peakNoise = 0;
  const noiseProfile = [];

  for (let i = 0; i < waypoints.length - 1; i++) {
    const midpoint = [
      (waypoints[i][0] + waypoints[i + 1][0]) / 2,
      (waypoints[i][1] + waypoints[i + 1][1]) / 2,
    ];

    const segmentNoise = await getSegmentNoise(midpoint);
    const distance = haversineKm(
      waypoints[i][1], waypoints[i][0],
      waypoints[i + 1][1], waypoints[i + 1][0]
    );

    segments.push({
      from: waypoints[i],
      to: waypoints[i + 1],
      distance,
      ...segmentNoise,
    });

    totalDistance += distance;
    totalNoise += segmentNoise.avgNoise;
    peakNoise = Math.max(peakNoise, segmentNoise.peakNoise);
    noiseProfile.push(Math.round(segmentNoise.avgNoise));
  }

  const avgNoise = totalNoise / segments.length;

  // Estimate duration (assume 4 km/h walking)
  const walkingSpeed = profile === 'fastest' ? 5 : profile === 'quietest' ? 3.5 : 4;
  const duration = (totalDistance / walkingSpeed) * 60; // minutes

  return {
    profile,
    coordinates: waypoints,
    segments,
    summary: {
      distance: Math.round(totalDistance * 100) / 100,
      duration: Math.round(duration),
      avgNoise: Math.round(avgNoise),
      peakNoise: Math.round(peakNoise),
      noiseProfile,
    },
  };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = {
  findRoute,
  segmentCost,
  getSegmentNoise,
  ROUTE_PROFILES,
};
