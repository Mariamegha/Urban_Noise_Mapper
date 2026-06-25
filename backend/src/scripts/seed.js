/**
 * Database seeding script - generates sample noise readings for development.
 */
require('dotenv').config({ path: '../../.env.example' });
const mongoose = require('mongoose');
const NoiseReading = require('../models/NoiseReading');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/noise_mapper';

// Bangalore city bounds
const LAT_MIN = 12.85;
const LAT_MAX = 13.05;
const LNG_MIN = 77.50;
const LNG_MAX = 77.70;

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

async function seed() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected.');

  // Clear existing data
  await NoiseReading.deleteMany({});
  await User.deleteMany({});
  console.log('Cleared existing data.');

  // Create demo user
  const demoUser = new User({
    username: 'demo',
    email: 'demo@noisemapper.dev',
    password: 'demo1234',
  });
  await demoUser.save();
  console.log('Created demo user (demo@noisemapper.dev / demo1234)');

  // Generate 5000 noise readings
  const readings = [];
  for (let i = 0; i < 5000; i++) {
    const lat = randomInRange(LAT_MIN, LAT_MAX);
    const lng = randomInRange(LNG_MIN, LNG_MAX);
    const hour = Math.floor(Math.random() * 24);

    // Simulate realistic noise patterns
    let baseNoise = 45;
    if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 19)) {
      baseNoise = 75; // Rush hours
    } else if (hour >= 22 || hour <= 5) {
      baseNoise = 35; // Night
    } else if (hour >= 11 && hour <= 16) {
      baseNoise = 60; // Daytime
    }

    const noiseLevel = Math.max(25, Math.min(100, gaussianRandom(baseNoise, 10)));

    // Weight source distribution
    const sourceWeights = [50, 15, 20, 10, 2, 1, 1, 1, 0];
    const totalWeight = sourceWeights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let sourceIdx = 0;
    for (let j = 0; j < sourceWeights.length; j++) {
      rand -= sourceWeights[j];
      if (rand <= 0) {
        sourceIdx = j;
        break;
      }
    }

    const daysAgo = Math.floor(Math.random() * 10);
    const timestamp = new Date();
    timestamp.setDate(timestamp.getDate() - daysAgo);
    timestamp.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

    readings.push({
      location: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      noiseLevel: Math.round(noiseLevel * 10) / 10,
      source: SOURCES[sourceIdx],
      confidence: Math.random() * 0.5 + 0.5,
      userId: demoUser._id,
      verified: Math.random() > 0.7,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  // Bulk insert
  await NoiseReading.insertMany(readings);
  console.log(`Inserted ${readings.length} noise readings.`);

  // Create geospatial indexes
  await NoiseReading.createIndexes();
  console.log('Indexes created.');

  console.log('\nSeed complete!');
  console.log('Stats:');
  const avgNoise = readings.reduce((sum, r) => sum + r.noiseLevel, 0) / readings.length;
  const peakNoise = Math.max(...readings.map((r) => r.noiseLevel));
  console.log(`  Average noise: ${avgNoise.toFixed(1)} dB`);
  console.log(`  Peak noise: ${peakNoise.toFixed(1)} dB`);
  console.log(`  Readings: ${readings.length}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
