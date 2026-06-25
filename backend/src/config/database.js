const mongoose = require('mongoose');
const logger = require('./logger');

let memoryServer = null;

async function connectDB() {
  const useMemory = process.env.USE_MEMORY_DB === 'true';
  let uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/noise_mapper';

  // Use in-memory MongoDB for local dev when requested or no real Mongo available
  if (useMemory) {
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      logger.info('Using in-memory MongoDB');
    } catch (err) {
      logger.warn('mongodb-memory-server unavailable, falling back to MONGODB_URI');
    }
  }

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  });

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = { connectDB, disconnectDB };
