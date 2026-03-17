/**
 * GameHistory Model
 * Stores completed game records for history/leaderboard
 */

const mongoose = require('mongoose');

const GameHistorySchema = new mongoose.Schema({
  roomCode: { type: String, required: true },
  players: [{
    playerId: String,
    username: String,
    finalPoints: Number,
    place: Number,
    roundsPlayed: Number,
  }],
  winner: {
    playerId: String,
    username: String,
  },
  totalRounds: Number,
  duration: Number, // seconds
  roundHistory: Array,
}, {
  timestamps: true,
});

GameHistorySchema.index({ 'winner.playerId': 1 });
GameHistorySchema.index({ createdAt: -1 });

module.exports = mongoose.model('GameHistory', GameHistorySchema);
