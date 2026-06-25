const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('../config/logger');

let io = null;

function setupWebSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  // Auth middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET || 'dev-secret-change-in-production'
        );
        socket.userId = decoded.userId;
      } catch (err) {
        // Allow anonymous connections but with limited features
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    logger.info(`Client connected: ${socket.id}`);

    // Subscribe to geographic area for real-time updates
    socket.on('subscribe:area', (bounds) => {
      // Leave previous area room
      const rooms = [...socket.rooms];
      rooms.forEach((room) => {
        if (room.startsWith('area:')) socket.leave(room);
      });

      // Join new area room (simplified - grid-based room allocation)
      const roomId = `area:${Math.floor(bounds.north)}:${Math.floor(bounds.west)}`;
      socket.join(roomId);
      socket.currentBounds = bounds;
    });

    socket.on('unsubscribe:area', () => {
      const rooms = [...socket.rooms];
      rooms.forEach((room) => {
        if (room.startsWith('area:')) socket.leave(room);
      });
      socket.currentBounds = null;
    });

    // Handle real-time noise submission via WebSocket
    socket.on('noise:submit', (data) => {
      // Broadcast to all clients in the same area
      const rooms = [...socket.rooms];
      rooms.forEach((room) => {
        if (room.startsWith('area:')) {
          socket.to(room).emit('noise:reading', {
            ...data,
            id: `ws-${Date.now()}`,
            timestamp: new Date().toISOString(),
          });
        }
      });
    });

    socket.on('disconnect', () => {
      logger.info(`Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) throw new Error('WebSocket not initialized');
  return io;
}

module.exports = { setupWebSocket, getIO };
