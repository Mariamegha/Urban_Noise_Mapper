const Redis = require('ioredis');
const logger = require('./logger');

let redis = null;

async function connectRedis() {
  // Allow disabling Redis entirely for local dev
  if (process.env.REDIS_DISABLED === 'true') {
    logger.info('Redis disabled via REDIS_DISABLED');
    return null;
  }

  const url = process.env.REDIS_URL || 'redis://localhost:6379';

  return new Promise((resolve, reject) => {
    const client = new Redis(url, {
      maxRetriesPerRequest: 1,
      retryStrategy: () => null, // do not keep retrying on initial failure
      lazyConnect: true,
    });

    client.on('error', (err) => {
      logger.error('Redis error:', err.message);
    });

    client
      .connect()
      .then(() => {
        redis = client;
        logger.info('Redis connected');
        resolve(client);
      })
      .catch((err) => {
        client.disconnect();
        reject(err);
      });
  });
}

function getRedis() {
  if (!redis) throw new Error('Redis not initialized');
  return redis;
}

module.exports = { connectRedis, getRedis };
