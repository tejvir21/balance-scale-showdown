/**
 * useGameActions
 * A single hook that exposes every game action a component might need.
 * Components import this instead of reaching for socket + state separately.
 *
 * Usage:
 *   const { submitNumber, sendChat, toggleReady, startGame, leaveRoom } = useGameActions();
 */

import { useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { useGame } from '../context/GameContext';
import toast from 'react-hot-toast';

export function useGameActions() {
  const { socket, connected } = useSocket();
  const { state, actions } = useGame();
  const { roomCode, playerId } = state;

  /** Guard: warn and return false if socket not ready */
  const guard = useCallback(() => {
    if (!connected || !socket) {
      toast.error('Not connected — please wait…');
      return false;
    }
    if (!roomCode || !playerId) {
      toast.error('Not in a room');
      return false;
    }
    return true;
  }, [connected, socket, roomCode, playerId]);

  // ── Room actions ───────────────────────────────────────────────────────────

  const createRoom = useCallback((username) => {
    if (!connected || !socket) return toast.error('Not connected');
    if (!username?.trim()) return toast.error('Enter a username first!');
    const savedId = localStorage.getItem('bss_playerId');
    socket.emit('create_room', { username: username.trim(), playerId: savedId });
  }, [socket, connected]);

  const joinRoom = useCallback((username, code) => {
    if (!connected || !socket) return toast.error('Not connected');
    if (!username?.trim()) return toast.error('Enter a username first!');
    if (!code?.trim()) return toast.error('Enter a room code!');
    const savedId = localStorage.getItem('bss_playerId');
    const savedRoom = localStorage.getItem('bss_roomCode');
    socket.emit('join_room', {
      username: username.trim(),
      roomCode: code.trim().toUpperCase(),
      playerId: savedRoom === code.trim().toUpperCase() ? savedId : null,
    });
  }, [socket, connected]);

  const leaveRoom = useCallback(() => {
    actions.reset();
    localStorage.removeItem('bss_playerId');
    localStorage.removeItem('bss_roomCode');
  }, [actions]);

  // ── Lobby actions ──────────────────────────────────────────────────────────

  const toggleReady = useCallback(() => {
    if (!guard()) return;
    socket.emit('player_ready', { roomCode, playerId });
  }, [socket, guard, roomCode, playerId]);

  const startGame = useCallback(() => {
    if (!guard()) return;
    const room = state.room;
    if (!room) return;
    const activePlayers = room.players.filter(p => !p.isSpectator);
    if (activePlayers.length < 2) return toast.error('Need at least 2 players to start!');
    socket.emit('start_game', { roomCode, playerId });
  }, [socket, guard, roomCode, playerId, state.room]);

  // ── Game actions ───────────────────────────────────────────────────────────

  const submitNumber = useCallback((number) => {
    if (!guard()) return;
    if (state.hasSubmitted) return toast.error('Already submitted this round!');
    const num = Number(number);
    if (isNaN(num) || num < 0 || num > 100) return toast.error('Number must be 0–100');
    socket.emit('submit_number', { roomCode, playerId, number: num });
  }, [socket, guard, roomCode, playerId, state.hasSubmitted]);

  // ── Chat ───────────────────────────────────────────────────────────────────

  const sendChat = useCallback((message) => {
    if (!guard()) return;
    const trimmed = message?.trim();
    if (!trimmed) return;
    if (trimmed.length > 200) return toast.error('Message too long (max 200 chars)');
    socket.emit('chat_message', { roomCode, playerId, message: trimmed });
  }, [socket, guard, roomCode, playerId]);

  return {
    createRoom,
    joinRoom,
    leaveRoom,
    toggleReady,
    startGame,
    submitNumber,
    sendChat,
    // Expose raw socket for edge cases
    socket,
    connected,
  };
}
