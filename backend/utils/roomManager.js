/**
 * RoomManager
 * In-memory room state management for real-time gameplay.
 * Syncs to MongoDB for persistence.
 */

const { v4: uuidv4 } = require('uuid');

class RoomManager {
  constructor() {
    /** @type {Map<string, Object>} roomCode -> room state */
    this.rooms = new Map();
    /** @type {Map<string, string>} socketId -> roomCode */
    this.socketToRoom = new Map();
    /** @type {Map<string, string>} playerId -> socketId (for rejoin) */
    this.playerIdToSocket = new Map();
    /** @type {Map<string, NodeJS.Timeout>} roomCode -> round timer */
    this.roundTimers = new Map();
  }

  // ─── Room Lifecycle ────────────────────────────────────────────────────────

  /**
   * Generate a unique 6-char room code
   */
  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do {
      code = Array.from({ length: 6 }, () =>
        chars[Math.floor(Math.random() * chars.length)]
      ).join('');
    } while (this.rooms.has(code));
    return code;
  }

  /**
   * Create a new room
   */
  createRoom(socketId, username, playerId) {
    const roomCode = this.generateRoomCode();
    const pid = playerId || uuidv4();

    const room = {
      roomCode,
      hostId: pid,
      status: 'waiting', // waiting | playing | finished
      players: [],
      spectators: [],
      currentRound: 0,
      roundHistory: [],
      winner: null,
      submissions: new Map(), // playerId -> number (current round)
      settings: {
        roundTimeLimit: 20,
        startingPoints: 10,
        pointsDeductedPerRound: 2,
        targetMultiplier: 0.8,
      },
      chat: [],
      createdAt: Date.now(),
    };

    // Add host as first player
    const host = this._createPlayer(socketId, pid, username, true);
    room.players.push(host);

    this.rooms.set(roomCode, room);
    this.socketToRoom.set(socketId, roomCode);
    this.playerIdToSocket.set(pid, socketId);

    return { room, playerId: pid };
  }

  /**
   * Join an existing room
   */
  joinRoom(socketId, roomCode, username, existingPlayerId = null) {
    const room = this.rooms.get(roomCode);
    if (!room) return { error: 'Room not found' };
    if (room.status === 'finished') return { error: 'Game has already ended' };

    // ── Rejoin logic ──
    if (existingPlayerId) {
      const existing = room.players.find(p => p.playerId === existingPlayerId);
      if (existing) {
        const oldSocketId = existing.socketId;
        existing.socketId = socketId;
        existing.disconnectedAt = null;
        this.socketToRoom.set(socketId, roomCode);
        this.playerIdToSocket.set(existingPlayerId, socketId);
        if (oldSocketId !== socketId) {
          this.socketToRoom.delete(oldSocketId);
        }
        return { room, playerId: existingPlayerId, rejoined: true };
      }
    }

    // ── New join ──
    if (room.status === 'playing') {
      // Allow joining as spectator if game in progress
      const pid = uuidv4();
      const spectator = this._createPlayer(socketId, pid, username, false, true);
      room.spectators.push(spectator);
      this.socketToRoom.set(socketId, roomCode);
      this.playerIdToSocket.set(pid, socketId);
      return { room, playerId: pid, asSpectator: true };
    }

    const activePlayers = room.players.filter(p => p.isAlive);
    if (activePlayers.length >= 10) return { error: 'Room is full (max 10 players)' };

    const pid = uuidv4();
    const player = this._createPlayer(socketId, pid, username, false);
    room.players.push(player);
    this.socketToRoom.set(socketId, roomCode);
    this.playerIdToSocket.set(pid, socketId);

    return { room, playerId: pid };
  }

  /**
   * Mark player as disconnected (don't remove immediately - allow rejoin)
   */
  disconnectPlayer(socketId) {
    const roomCode = this.socketToRoom.get(socketId);
    if (!roomCode) return null;

    const room = this.rooms.get(roomCode);
    if (!room) return null;

    const player = room.players.find(p => p.socketId === socketId);
    if (player) {
      player.disconnectedAt = Date.now();
      // Auto-remove after 2 minutes if no rejoin
      setTimeout(() => {
        const currentRoom = this.rooms.get(roomCode);
        if (!currentRoom) return;
        const p = currentRoom.players.find(pp => pp.playerId === player.playerId);
        if (p && p.disconnectedAt && Date.now() - p.disconnectedAt > 120000) {
          currentRoom.players = currentRoom.players.filter(pp => pp.playerId !== player.playerId);
          this.playerIdToSocket.delete(player.playerId);
        }
      }, 120000);
    }

    // Check spectators too
    const specIdx = room.spectators.findIndex(s => s.socketId === socketId);
    if (specIdx !== -1) room.spectators.splice(specIdx, 1);

    this.socketToRoom.delete(socketId);
    return { room, roomCode, player };
  }

  // ─── Game Flow ─────────────────────────────────────────────────────────────

  /**
   * Start the game (host only)
   */
  startGame(roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) return { error: 'Room not found' };
    if (room.status !== 'waiting') return { error: 'Game already started' };

    const alivePlayers = room.players.filter(p => p.isAlive);
    if (alivePlayers.length < 2) return { error: 'Need at least 2 players to start' };

    room.status = 'playing';
    room.currentRound = 1;
    room.submissions = new Map();

    return { room };
  }

  /**
   * Submit a number for the current round
   */
  submitNumber(roomCode, playerId, number) {
    const room = this.rooms.get(roomCode);
    if (!room) return { error: 'Room not found' };
    if (room.status !== 'playing') return { error: 'Game not in progress' };

    const player = room.players.find(p => p.playerId === playerId && p.isAlive);
    if (!player) return { error: 'Player not found or eliminated' };
    if (player.isSpectator) return { error: 'Spectators cannot submit' };

    const num = parseInt(number, 10);
    if (isNaN(num) || num < 0 || num > 100) return { error: 'Number must be between 0 and 100' };

    if (room.submissions.has(playerId)) return { error: 'Already submitted this round' };

    room.submissions.set(playerId, num);

    const alivePlayers = room.players.filter(p => p.isAlive && !p.isSpectator);
    const allSubmitted = alivePlayers.every(p => room.submissions.has(p.playerId));

    return { room, allSubmitted, submittedCount: room.submissions.size, totalCount: alivePlayers.length };
  }

  /**
   * Calculate round results and update scores
   */
  calculateRoundResults(roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) return { error: 'Room not found' };

    const alivePlayers = room.players.filter(p => p.isAlive && !p.isSpectator);

    // Edge case: only 1 (or 0) players alive — game should end
    if (alivePlayers.length <= 1) {
      room.status = 'finished';
      room.winner = alivePlayers[0]
        ? { playerId: alivePlayers[0].playerId, username: alivePlayers[0].username }
        : null;
      return { room, result: null, gameOver: true, winner: room.winner };
    }

    // Players who didn't submit are auto-assigned 50 (median — not heavily penalized for disconnects)
    alivePlayers.forEach(player => {
      if (!room.submissions.has(player.playerId)) {
        room.submissions.set(player.playerId, 50);
      }
    });

    // Build submission list
    const submissions = alivePlayers.map(player => ({
      playerId: player.playerId,
      username: player.username,
      number: room.submissions.get(player.playerId),
    }));

    // Calculate average and target
    const sum = submissions.reduce((acc, s) => acc + s.number, 0);
    const average = sum / submissions.length;
    const target = average * room.settings.targetMultiplier;

    // Find distances from target
    const withDistances = submissions.map(s => ({
      ...s,
      distance: Math.abs(s.number - target),
    }));

    // Sort by distance descending
    withDistances.sort((a, b) => b.distance - a.distance);
    const maxDistance = withDistances[0].distance;

    // Find ALL players tied at the maximum distance (the "losers")
    // e.g. if everyone picks 50: avg=50, target=40, distance=10 for all → everyone loses
    const tiedLosers = withDistances.filter(
      s => Math.abs(s.distance - maxDistance) < 0.0001 // float-safe equality
    );
    const isTie = tiedLosers.length > 1;

    // Deduct points from every tied loser
    const eliminatedPlayers = [];
    tiedLosers.forEach(loserData => {
      const loserPlayer = room.players.find(p => p.playerId === loserData.playerId);
      if (loserPlayer) {
        loserPlayer.points = Math.max(0, loserPlayer.points - room.settings.pointsDeductedPerRound);
        if (loserPlayer.points <= 0) {
          loserPlayer.isAlive = false;
          eliminatedPlayers.push(loserPlayer);
        }
      }
    });

    // Primary loser for result reporting (first in tie list, alphabetically stable)
    tiedLosers.sort((a, b) => a.username.localeCompare(b.username));
    const primaryLoser = tiedLosers[0];
    const primaryLoserPlayer = room.players.find(p => p.playerId === primaryLoser.playerId);

    // Build round result
    const result = {
      roundNumber: room.currentRound,
      submissions: withDistances,
      average: Math.round(average * 100) / 100,
      target: Math.round(target * 100) / 100,
      isTie,
      tiedLosers: tiedLosers.map(l => ({
        playerId: l.playerId,
        username: l.username,
        number: l.number,
        distanceFromTarget: Math.round(l.distance * 100) / 100,
      })),
      // `loser` kept for backward-compat with frontend (shows primary loser)
      loser: {
        playerId: primaryLoser.playerId,
        username: primaryLoser.username,
        distanceFromTarget: Math.round(primaryLoser.distance * 100) / 100,
        number: primaryLoser.number,
      },
      pointsDeducted: room.settings.pointsDeductedPerRound,
      eliminated: eliminatedPlayers.length > 0,
      eliminatedPlayers: eliminatedPlayers.map(p => ({
        playerId: p.playerId,
        username: p.username,
      })),
      playerStates: room.players.map(p => ({
        playerId: p.playerId,
        username: p.username,
        points: p.points,
        isAlive: p.isAlive,
      })),
    };

    room.roundHistory.push(result);

    // Clear submissions for next round
    room.submissions = new Map();

    // Check win condition
    const remainingPlayers = room.players.filter(p => p.isAlive && !p.isSpectator);
    if (remainingPlayers.length <= 1) {
      room.status = 'finished';
      if (remainingPlayers.length === 1) {
        room.winner = {
          playerId: remainingPlayers[0].playerId,
          username: remainingPlayers[0].username,
        };
      }
      return { room, result, gameOver: true, winner: room.winner };
    }

    room.currentRound += 1;
    return { room, result, gameOver: false };
  }

  // ─── Chat ──────────────────────────────────────────────────────────────────

  addChatMessage(roomCode, playerId, message) {
    const room = this.rooms.get(roomCode);
    if (!room) return null;

    const player = [...room.players, ...room.spectators].find(p => p.playerId === playerId);
    if (!player) return null;

    const trimmed = message.trim().slice(0, 200);
    if (!trimmed) return null;

    const chatMsg = {
      id: uuidv4(),
      playerId,
      username: player.username,
      message: trimmed,
      timestamp: Date.now(),
    };

    room.chat.push(chatMsg);
    if (room.chat.length > 100) room.chat.shift(); // keep last 100 messages

    return chatMsg;
  }

  // ─── Utilities ─────────────────────────────────────────────────────────────

  getRoomBySocketId(socketId) {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) : null;
  }

  getRoomCode(socketId) {
    return this.socketToRoom.get(socketId);
  }

  getRoom(roomCode) {
    return this.rooms.get(roomCode);
  }

  /**
   * Serialize room for client (removes internal Maps / private data)
   */
  serializeRoom(room) {
    return {
      roomCode: room.roomCode,
      hostId: room.hostId,
      status: room.status,
      players: room.players.map(p => ({
        playerId: p.playerId,
        username: p.username,
        points: p.points,
        isHost: p.isHost,
        isAlive: p.isAlive,
        isReady: p.isReady,
        isSpectator: p.isSpectator,
        isConnected: !p.disconnectedAt,
        avatar: p.avatar,
        hasSubmitted: room.submissions ? room.submissions.has(p.playerId) : false,
      })),
      spectators: room.spectators.map(s => ({
        playerId: s.playerId,
        username: s.username,
        isSpectator: true,
      })),
      currentRound: room.currentRound,
      roundHistory: room.roundHistory,
      winner: room.winner,
      settings: room.settings,
      submittedCount: room.submissions ? room.submissions.size : 0,
      totalAlive: room.players.filter(p => p.isAlive && !p.isSpectator).length,
      chat: room.chat.slice(-30), // last 30 messages
    };
  }

  _createPlayer(socketId, playerId, username, isHost = false, isSpectator = false) {
    return {
      socketId,
      playerId,
      username: username.trim().slice(0, 20) || 'Anonymous',
      points: 10,
      isHost,
      isAlive: true,
      isReady: isHost, // host is auto-ready
      isSpectator,
      disconnectedAt: null,
      avatar: Math.floor(Math.random() * 8),
    };
  }
}

// Export a singleton
module.exports = new RoomManager();
