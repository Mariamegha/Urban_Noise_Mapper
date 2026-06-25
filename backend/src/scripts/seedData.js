/**
 * Reusable seeding logic. Can be called in-process (after DB connect)
 * or standalone via seed.js. Generates demo readings, a user, and reports.
 */
const NoiseReading = require('../models/NoiseReading');
const User = require('../models/User');
const Report = require('../models/Report');
const logger = require('../config/logger');

// Bangalore city bounds
const LAT_MIN = 12.85;
const LAT_MAX = 13.05;
const LNG_MIN = 77.5;
const LNG_MAX = 77.7;

const SOURCES = ['traffic', 'construction', 'honking', 'industrial', 'siren', 'music', 'speech', 'animal', 'unknown'];

function randomInRange(min, max) {
  return Math.random() * (max - min) + min;
}

function gaussianRandom(mean, stdDev) {
  const u1 = Math.random();
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * stdDev;
}

async function seedDatabase({ count = 5000, force = false } = {}) {
  const existing = await NoiseReading.estimatedDocumentCount();
  if (existing > 0 && !force) {
    logger.info(`Database already has ${existing} readings, skipping seed`);
    return;
  }

  await NoiseReading.deleteMany({});
  await User.deleteMany({});
  await Report.deleteMany({});

  // Demo user
  const demoUser = new User({
    username: 'demo',
    email: 'demo@noisemapper.dev',
    password: 'demo1234',
  });
  await demoUser.save();

  // Generate readings
  const readings = [];
  for (let i = 0; i < count; i++) {
    const lat = randomInRange(LAT_MIN, LAT_MAX);
    const lng = randomInRange(LNG_MIN, LNG_MAX);
    const hour = Math.floor(Math.random() * 24);

    let baseNoise = 45;
    if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 19)) baseNoise = 75;
    else if (hour >= 22 || hour <= 5) baseNoise = 35;
    else if (hour >= 11 && hour <= 16) baseNoise = 60;

    const noiseLevel = Math.max(25, Math.min(100, gaussianRandom(baseNoise, 10)));

    const sourceWeights = [50, 15, 20, 10, 2, 1, 1, 1, 0];
    const totalWeight = sourceWeights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let sourceIdx = 0;
    for (let j = 0; j < sourceWeights.length; j++) {
      rand -= sourceWeights[j];
      if (rand <= 0) { sourceIdx = j; break; }
    }

    const minutesAgo = Math.floor(Math.random() * 24 * 60);
    const timestamp = new Date(Date.now() - minutesAgo * 60 * 1000);

    readings.push({
      location: { type: 'Point', coordinates: [lng, lat] },
      noiseLevel: Math.round(noiseLevel * 10) / 10,
      source: SOURCES[sourceIdx],
      confidence: Math.random() * 0.5 + 0.5,
      userId: demoUser._id,
      verified: Math.random() > 0.7,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
  await NoiseReading.insertMany(readings);

  // A few community reports
  const reportSamples = [
    { source: 'construction', severity: 4, noiseLevel: 84, note: 'Drilling noise since morning, unbearable', lat: 12.935, lng: 77.624 },
    { source: 'honking', severity: 3, noiseLevel: 78, note: 'Signal junction, constant honking', lat: 12.95, lng: 77.64 },
    { source: 'industrial', severity: 5, noiseLevel: 92, note: 'Factory running at night, noise ordinance?', lat: 12.96, lng: 77.63 },
  ];
  await Report.insertMany(
    reportSamples.map((r) => ({
      userId: demoUser._id,
      location: { type: 'Point', coordinates: [r.lng, r.lat] },
      source: r.source,
      severity: r.severity,
      noiseLevel: r.noiseLevel,
      note: r.note,
      upvotes: Math.floor(Math.random() * 30),
      downvotes: Math.floor(Math.random() * 3),
    }))
  );

  await NoiseReading.createIndexes();
  await Report.createIndexes();

  logger.info(`Seeded ${readings.length} readings, ${reportSamples.length} reports, 1 demo user`);
}

module.exports = { seedDatabase };
