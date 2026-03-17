/**
 * Balance Scale Showdown - Main Server
 * Express + Socket.io backend with MongoDB
 */

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');

const roomRoutes = require('./routes/rooms');
const gameRoutes = require('./routes/games');
const { registerSocketHandlers } = require('./socket/socketHandlers');
const { rateLimiter, requestLogger, sanitizeBody } = require('./middleware');

const app = express();
const httpServer = http.createServer(app);

// ─── Socket.io Setup ────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

// ─── Express Middleware ──────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(requestLogger);
app.use(sanitizeBody);
// Rate-limit REST API (not socket — socket has its own flow control)
app.use('/api', rateLimiter({ windowMs: 60_000, maxRequests: 120 }));

// ─── REST Routes ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));
app.use('/api/rooms', roomRoutes);
app.use('/api/games', gameRoutes);

// ─── Socket.io Event Handlers ────────────────────────────────────────────────
registerSocketHandlers(io);

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/balance-scale-showdown');
    console.log('✅ MongoDB connected');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    // Gracefully continue without DB (in-memory mode)
    console.warn('⚠️  Running in in-memory mode (no persistence)');
  }
};

// ─── Start Server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🎮 Balance Scale Showdown ready!`);
  });
});

module.exports = { app, io };
