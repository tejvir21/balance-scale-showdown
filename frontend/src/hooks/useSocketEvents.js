/**
 * useSocketEvents
 * Connects Socket.io events to game state actions
 */

import { useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { useGame } from '../context/GameContext';
import toast from 'react-hot-toast';

export function useSocketEvents() {
  const { socket } = useSocket();
  const { actions } = useGame();

  useEffect(() => {
    if (!socket) return;

    // ── Room events ─────────────────────────────────────────────────────────

    socket.on('room_created', (data) => {
      actions.roomCreated(data);
      // Persist for rejoin
      localStorage.setItem('bss_playerId', data.playerId);
      localStorage.setItem('bss_roomCode', data.roomCode);
    });

    socket.on('room_joined', (data) => {
      actions.roomJoined(data);
      localStorage.setItem('bss_playerId', data.playerId);
      localStorage.setItem('bss_roomCode', data.roomCode);
      if (data.rejoined) {
        toast.success('Rejoined the game!');
      } else if (data.asSpectator) {
        toast('Joined as spectator 👀');
      }
    });

    socket.on('player_joined', ({ room, username, rejoined }) => {
      actions.updateRoom(room);
      if (rejoined) {
        toast(`${username} reconnected 🔄`);
      } else {
        toast(`${username} joined! 👋`);
      }
    });

    socket.on('player_ready_update', ({ room }) => {
      actions.updateRoom(room);
    });

    socket.on('player_disconnected', ({ room, username }) => {
      actions.updateRoom(room);
      toast(`${username} disconnected ⚡`);
    });

    // ── Game events ──────────────────────────────────────────────────────────

    socket.on('game_started', (data) => {
      actions.gameStarted(data);
      toast.success('Game started! 🎮', { icon: '⚖️' });
    });

    socket.on('round_timer', ({ timeLeft, total, round }) => {
      actions.timerUpdate({ timeLeft, total });
      if (timeLeft === 10) toast('⏰ 10 seconds left!', { duration: 2000 });
    });

    socket.on('number_submitted', ({ success, number }) => {
      if (success) {
        actions.numberSubmitted(number);
        toast.success(`Locked in: ${number}`, { icon: '🔒', duration: 2000 });
      }
    });

    socket.on('submission_update', ({ submittedCount, totalCount }) => {
      // Room state updates handled via reveal_results / next_round
    });

    socket.on('reveal_results', (data) => {
      actions.revealResults(data);
    });

    socket.on('update_scores', () => {
      // Scores are bundled in reveal_results room state
    });

    socket.on('eliminate_player', ({ username, playerId }) => {
      toast.error(`${username} has been eliminated! 💀`, { duration: 4000 });
    });

    socket.on('next_round', (data) => {
      actions.nextRound(data);
    });

    socket.on('game_over', (data) => {
      actions.gameOver(data);
    });

    // ── Chat ─────────────────────────────────────────────────────────────────

    socket.on('chat_message', (msg) => {
      actions.addChat(msg);
    });

    // ── Errors ───────────────────────────────────────────────────────────────

    socket.on('error', ({ message }) => {
      toast.error(message || 'Something went wrong');
    });

    return () => {
      socket.off('room_created');
      socket.off('room_joined');
      socket.off('player_joined');
      socket.off('player_ready_update');
      socket.off('player_disconnected');
      socket.off('game_started');
      socket.off('round_timer');
      socket.off('number_submitted');
      socket.off('submission_update');
      socket.off('reveal_results');
      socket.off('update_scores');
      socket.off('eliminate_player');
      socket.off('next_round');
      socket.off('game_over');
      socket.off('chat_message');
      socket.off('error');
    };
  }, [socket, actions]);
}
