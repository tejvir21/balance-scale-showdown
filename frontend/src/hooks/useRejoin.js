/**
 * useRejoin
 * On mount, checks localStorage for a saved playerId + roomCode.
 * If found, automatically attempts to rejoin the room.
 * This restores state after a page refresh or accidental tab close.
 */

import { useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useGame } from '../context/GameContext';

export function useRejoin() {
  const { socket, connected } = useSocket();
  const { state } = useGame();
  const attempted = useRef(false);

  useEffect(() => {
    // Only attempt once, only when socket is freshly connected,
    // and only when we're on the home screen (not already in a room)
    if (!connected || !socket || attempted.current || state.screen !== 'home') return;

    const savedPlayerId = localStorage.getItem('bss_playerId');
    const savedRoomCode = localStorage.getItem('bss_roomCode');
    const savedUsername = localStorage.getItem('bss_username');

    if (savedPlayerId && savedRoomCode && savedUsername) {
      attempted.current = true;
      console.log(`🔄 Attempting rejoin: room ${savedRoomCode} as ${savedUsername}`);

      // Verify room still exists before emitting join
      fetch(`/api/rooms/${savedRoomCode}`)
        .then(res => res.json())
        .then(data => {
          if (data.exists && data.status !== 'finished') {
            socket.emit('join_room', {
              roomCode: savedRoomCode,
              username: savedUsername,
              playerId: savedPlayerId,
            });
          } else {
            // Room is gone — clear stale storage
            localStorage.removeItem('bss_playerId');
            localStorage.removeItem('bss_roomCode');
          }
        })
        .catch(() => {
          // Server unreachable — clear stale storage silently
          localStorage.removeItem('bss_playerId');
          localStorage.removeItem('bss_roomCode');
        });
    }
  }, [connected, socket, state.screen]);
}
