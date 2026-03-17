/**
 * Room REST Routes
 * For room validation and game history retrieval
 */

const express = require('express');
const router = express.Router();
const roomManager = require('../utils/roomManager');

// GET /api/rooms/:roomCode - Check if a room exists
router.get('/:roomCode', (req, res) => {
  const room = roomManager.getRoom(req.params.roomCode.toUpperCase());
  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }
  res.json({
    exists: true,
    roomCode: room.roomCode,
    status: room.status,
    playerCount: room.players.filter(p => p.isAlive).length,
    maxPlayers: 10,
  });
});

// GET /api/rooms - List active rooms (for debugging)
router.get('/', (req, res) => {
  const rooms = [];
  roomManager.rooms.forEach((room, code) => {
    rooms.push({
      roomCode: code,
      status: room.status,
      playerCount: room.players.length,
    });
  });
  res.json({ rooms, total: rooms.length });
});

module.exports = router;
