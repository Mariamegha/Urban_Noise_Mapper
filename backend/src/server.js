require('dotenv').config();
const http = require('http');
const app = require('./app');
const { setupWebSocket } = require('./services/websocket');
const { connectDB } = require('./config/database');
const { connectRedis } = require('./config/redis');
const { seedDatabase } = require('./scripts/seedData');
const alertEngine = require('./services/alertEngine');
const logger = require('./config/logger');

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Setup WebSocket
const io = setupWebSocket(server);

async function start() {
  try {
    await connectDB();
    logger.info('MongoDB connected');

    // Seed data when requested (useful for in-memory dev DB)
    if (process.env.SEED_ON_START === 'true' || process.env.USE_MEMORY_DB === 'true') {
      try {
        await seedDatabase({ count: 3000 });
      } catch (err) {
        logger.warn('Seeding failed:', err.message);
      }
    }

    // Redis is optional - the app degrades gracefully without it
    try {
      await connectRedis();
      logger.info('Redis connected');
    } catch (err) {
      logger.warn('Redis unavailable, continuing without cache:', err.message);
    }

    // Initialize the alert engine (cron-based monitoring + WebSocket broadcast)
    try {
      alertEngine.initialize(io);
    } catch (err) {
      logger.warn('Alert engine init failed:', err.message);
    }

    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`WebSocket ready on ws://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => process.exit(0));
});

start();
