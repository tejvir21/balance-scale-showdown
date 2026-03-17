/**
 * Socket.io Event Handlers
 * All real-time game events are handled here
 */

const roomManager = require('../utils/roomManager');

// Lazy-load GameHistory — works even if MongoDB is unavailable
let GameHistory = null;
try {
  GameHistory = require('../models/GameHistory');
} catch (e) {
  console.warn('GameHistory model unavailable — running without persistence');
}

// Active round timers: roomCode -> { interval, timeLeft, timeout }
const activeTimers = new Map();

/**
 * Register all socket event handlers
 * @param {import('socket.io').Server} io
 */
function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // ─── Room Management ───────────────────────────────────────────────────

    /**
     * Create a new game room
     * Payload: { username: string, playerId?: string }
     */
    socket.on('create_room', ({ username, playerId } = {}) => {
      try {
        if (!username?.trim()) {
          return socket.emit('error', { message: 'Username is required' });
        }

        const { room, playerId: pid } = roomManager.createRoom(socket.id, username, playerId);
        socket.join(room.roomCode);

        socket.emit('room_created', {
          roomCode: room.roomCode,
          playerId: pid,
          room: roomManager.serializeRoom(room),
        });

        console.log(`🏠 Room ${room.roomCode} created by ${username}`);
      } catch (err) {
        console.error('create_room error:', err);
        socket.emit('error', { message: 'Failed to create room' });
      }
    });

    /**
     * Join an existing room
     * Payload: { roomCode, username, playerId? }
     */
    socket.on('join_room', ({ roomCode, username, playerId } = {}) => {
      try {
        if (!roomCode?.trim() || !username?.trim()) {
          return socket.emit('error', { message: 'Room code and username are required' });
        }

        const result = roomManager.joinRoom(socket.id, roomCode.toUpperCase(), username, playerId);
        if (result.error) {
          return socket.emit('error', { message: result.error });
        }

        const { room, playerId: pid, rejoined, asSpectator } = result;
        socket.join(roomCode);

        // Notify the joining player
        socket.emit('room_joined', {
          roomCode: room.roomCode,
          playerId: pid,
          rejoined: !!rejoined,
          asSpectator: !!asSpectator,
          room: roomManager.serializeRoom(room),
        });

        // Notify everyone else in the room
        socket.to(roomCode).emit('player_joined', {
          room: roomManager.serializeRoom(room),
          username,
          rejoined: !!rejoined,
        });

        console.log(`👤 ${username} ${rejoined ? 're-joined' : 'joined'} room ${roomCode}`);
      } catch (err) {
        console.error('join_room error:', err);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    /**
     * Toggle player ready status
     * Payload: { roomCode, playerId }
     */
    socket.on('player_ready', ({ roomCode, playerId } = {}) => {
      try {
        const room = roomManager.getRoom(roomCode);
        if (!room) return socket.emit('error', { message: 'Room not found' });

        const player = room.players.find(p => p.playerId === playerId);
        if (!player) return socket.emit('error', { message: 'Player not found' });

        player.isReady = !player.isReady;

        io.to(roomCode).emit('player_ready_update', {
          room: roomManager.serializeRoom(room),
          playerId,
          isReady: player.isReady,
        });
      } catch (err) {
        console.error('player_ready error:', err);
      }
    });

    /**
     * Start the game (host only)
     * Payload: { roomCode, playerId }
     */
    socket.on('start_game', ({ roomCode, playerId } = {}) => {
      try {
        const room = roomManager.getRoom(roomCode);
        if (!room) return socket.emit('error', { message: 'Room not found' });
        if (room.hostId !== playerId) return socket.emit('error', { message: 'Only the host can start the game' });

        const result = roomManager.startGame(roomCode);
        if (result.error) return socket.emit('error', { message: result.error });

        io.to(roomCode).emit('game_started', {
          room: roomManager.serializeRoom(result.room),
          round: result.room.currentRound,
        });

        console.log(`🎮 Game started in room ${roomCode}`);

        // Start the first round timer
        startRoundTimer(io, roomCode);
      } catch (err) {
        console.error('start_game error:', err);
        socket.emit('error', { message: 'Failed to start game' });
      }
    });

    /**
     * Submit a number for the current round
     * Payload: { roomCode, playerId, number }
     */
    socket.on('submit_number', ({ roomCode, playerId, number } = {}) => {
      try {
        const result = roomManager.submitNumber(roomCode, playerId, number);
        if (result.error) return socket.emit('error', { message: result.error });

        const { allSubmitted, submittedCount, totalCount } = result;

        // Confirm to submitting player
        socket.emit('number_submitted', { success: true, number });

        // Update everyone on submission count (not the actual number - it's hidden)
        io.to(roomCode).emit('submission_update', {
          submittedCount,
          totalCount,
          playerId,
        });

        console.log(`📊 Room ${roomCode}: ${submittedCount}/${totalCount} submitted`);

        // If all submitted, end round early
        if (allSubmitted) {
          clearRoundTimer(roomCode);
          revealResults(io, roomCode);
        }
      } catch (err) {
        console.error('submit_number error:', err);
        socket.emit('error', { message: 'Failed to submit number' });
      }
    });

    // ─── Chat ──────────────────────────────────────────────────────────────

    /**
     * Send chat message
     * Payload: { roomCode, playerId, message }
     */
    socket.on('chat_message', ({ roomCode, playerId, message } = {}) => {
      try {
        const chatMsg = roomManager.addChatMessage(roomCode, playerId, message);
        if (!chatMsg) return;

        io.to(roomCode).emit('chat_message', chatMsg);
      } catch (err) {
        console.error('chat_message error:', err);
      }
    });

    // ─── Disconnect ────────────────────────────────────────────────────────

    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
      const result = roomManager.disconnectPlayer(socket.id);
      if (result) {
        const { room, roomCode, player } = result;
        if (player) {
          io.to(roomCode).emit('player_disconnected', {
            room: roomManager.serializeRoom(room),
            playerId: player.playerId,
            username: player.username,
          });
        }
      }
    });

    // ─── Dev/Debug ─────────────────────────────────────────────────────────
    socket.on('get_room_state', ({ roomCode } = {}) => {
      const room = roomManager.getRoom(roomCode);
      if (room) socket.emit('room_state', roomManager.serializeRoom(room));
    });
  });
}

// ─── Round Timer Logic ─────────────────────────────────────────────────────

/**
 * Start a countdown timer for a round
 */
function startRoundTimer(io, roomCode) {
  const room = roomManager.getRoom(roomCode);
  if (!room) return;

  const duration = room.settings.roundTimeLimit; // seconds
  let timeLeft = duration;

  // Clear any existing timer
  clearRoundTimer(roomCode);

  // Emit initial timer state
  io.to(roomCode).emit('round_timer', { timeLeft, total: duration, round: room.currentRound });

  // Countdown interval (every second)
  const interval = setInterval(() => {
    timeLeft -= 1;
    io.to(roomCode).emit('round_timer', { timeLeft, total: duration, round: room.currentRound });

    if (timeLeft <= 0) {
      clearInterval(interval);
      activeTimers.delete(roomCode);
      revealResults(io, roomCode);
    }
  }, 1000);

  activeTimers.set(roomCode, { interval, timeLeft });
}

/**
 * Clear an active round timer
 */
function clearRoundTimer(roomCode) {
  const timer = activeTimers.get(roomCode);
  if (timer) {
    clearInterval(timer.interval);
    activeTimers.delete(roomCode);
  }
}

/**
 * Calculate results and broadcast to room
 */
async function revealResults(io, roomCode) {
  const calcResult = roomManager.calculateRoundResults(roomCode);
  if (calcResult.error) {
    console.error('revealResults error:', calcResult.error);
    return;
  }

  const { room, result, gameOver, winner } = calcResult;

  // Edge case: game ended immediately (e.g. everyone disconnected)
  if (!result && gameOver) {
    setTimeout(() => {
      io.to(roomCode).emit('game_over', {
        winner,
        room: roomManager.serializeRoom(room),
        roundHistory: room.roundHistory,
      });
    }, 1000);
    return;
  }

  // Announce round results
  io.to(roomCode).emit('reveal_results', {
    result,
    room: roomManager.serializeRoom(room),
  });

  // Score update event
  io.to(roomCode).emit('update_scores', {
    players: room.players.map(p => ({
      playerId: p.playerId,
      username: p.username,
      points: p.points,
      isAlive: p.isAlive,
    })),
  });

  // Emit elimination events — one per eliminated player (handles ties)
  if (result.eliminated && result.eliminatedPlayers?.length > 0) {
    result.eliminatedPlayers.forEach(ep => {
      io.to(roomCode).emit('eliminate_player', {
        playerId: ep.playerId,
        username: ep.username,
      });
      console.log(`💀 ${ep.username} eliminated from room ${roomCode}`);
    });
  }

  // Game over
  if (gameOver) {
    // Persist completed game to MongoDB (best-effort)
    if (GameHistory) {
      try {
        const startTime = room.createdAt || Date.now() - 60000;
        const durationSeconds = Math.round((Date.now() - startTime) / 1000);
        const finalStandings = [...room.players]
          .sort((a, b) => b.points - a.points)
          .map((p, i) => ({
            playerId: p.playerId,
            username: p.username,
            finalPoints: p.points,
            place: i + 1,
            roundsPlayed: room.roundHistory.length,
          }));

        await GameHistory.create({
          roomCode,
          players: finalStandings,
          winner,
          totalRounds: room.roundHistory.length,
          duration: durationSeconds,
          roundHistory: room.roundHistory,
        });
        console.log(`💾 Game history saved for room ${roomCode}`);
      } catch (dbErr) {
        console.warn('Failed to save game history:', dbErr.message);
      }
    }

    setTimeout(() => {
      io.to(roomCode).emit('game_over', {
        winner,
        room: roomManager.serializeRoom(room),
        roundHistory: room.roundHistory,
      });
      console.log(`🏆 Game over in room ${roomCode}. Winner: ${winner?.username || 'Nobody'}`);
    }, 3000); // Brief delay before game over screen
    return;
  }

  // Start next round after a delay (time to read results)
  setTimeout(() => {
    const currentRoom = roomManager.getRoom(roomCode);
    if (!currentRoom || currentRoom.status !== 'playing') return;

    io.to(roomCode).emit('next_round', {
      round: currentRoom.currentRound,
      room: roomManager.serializeRoom(currentRoom),
    });

    startRoundTimer(io, roomCode);
  }, 6000); // 6 seconds to view results
}

module.exports = { registerSocketHandlers };
