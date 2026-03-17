/**
 * Room Model
 * Represents a game room with players and settings
 */

const mongoose = require('mongoose');

const PlayerSchema = new mongoose.Schema({
  socketId: { type: String, required: true },
  playerId: { type: String, required: true, unique: true },
  username: { type: String, required: true, trim: true },
  points: { type: Number, default: 10 },
  isHost: { type: Boolean, default: false },
  isAlive: { type: Boolean, default: true },
  isReady: { type: Boolean, default: false },
  isSpectator: { type: Boolean, default: false },
  disconnectedAt: { type: Date, default: null },
  avatar: { type: Number, default: 0 }, // avatar index for UI
}, { _id: false });

const RoundResultSchema = new mongoose.Schema({
  roundNumber: Number,
  submissions: [{
    playerId: String,
    username: String,
    number: Number,
  }],
  average: Number,
  target: Number,
  loser: {
    playerId: String,
    username: String,
    distanceFromTarget: Number,
  },
  pointsDeducted: Number,
}, { _id: false });

const RoomSchema = new mongoose.Schema({
  roomCode: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true,
  },
  hostId: { type: String, required: true },
  status: {
    type: String,
    enum: ['waiting', 'playing', 'finished'],
    default: 'waiting',
  },
  players: [PlayerSchema],
  maxPlayers: { type: Number, default: 10, min: 2, max: 10 },
  minPlayers: { type: Number, default: 2 },
  currentRound: { type: Number, default: 0 },
  roundHistory: [RoundResultSchema],
  winner: {
    playerId: String,
    username: String,
  },
  settings: {
    roundTimeLimit: { type: Number, default: 20 }, // seconds
    startingPoints: { type: Number, default: 10 },
    pointsDeductedPerRound: { type: Number, default: 2 },
    targetMultiplier: { type: Number, default: 0.8 }, // 80% of average
  },
  chatMessages: [{
    playerId: String,
    username: String,
    message: String,
    timestamp: { type: Date, default: Date.now },
  }],
}, {
  timestamps: true,
});

// Index for faster room code lookup
RoomSchema.index({ roomCode: 1 });
RoomSchema.index({ status: 1 });
RoomSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 }); // Auto-delete after 24h

module.exports = mongoose.model('Room', RoomSchema);
