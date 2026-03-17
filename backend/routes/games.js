/**
 * Game History REST Routes
 */

const express = require('express');
const router = express.Router();

let GameHistory;
try {
  GameHistory = require('../models/GameHistory');
} catch (e) {
  GameHistory = null;
}

// GET /api/games/history - Get recent game history
router.get('/history', async (req, res) => {
  try {
    if (!GameHistory) return res.json({ games: [], message: 'No DB connected' });
    const games = await GameHistory.find().sort({ createdAt: -1 }).limit(20).lean();
    res.json({ games });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// GET /api/games/leaderboard - Top winners
router.get('/leaderboard', async (req, res) => {
  try {
    if (!GameHistory) return res.json({ leaderboard: [], message: 'No DB connected' });
    const results = await GameHistory.aggregate([
      { $group: { _id: '$winner.playerId', username: { $first: '$winner.username' }, wins: { $sum: 1 } } },
      { $sort: { wins: -1 } },
      { $limit: 10 },
    ]);
    res.json({ leaderboard: results });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

module.exports = router;
