/**
 * GameContext
 * Central game state management
 */

import { createContext, useContext, useReducer, useCallback } from 'react';

const GameContext = createContext(null);

const INITIAL_STATE = {
  screen: 'home',       // home | lobby | game | results | gameover
  roomCode: null,
  playerId: null,
  username: null,
  room: null,
  currentRound: null,
  lastResult: null,
  timeLeft: null,
  totalTime: null,
  hasSubmitted: false,
  submittedNumber: null,
  chatMessages: [],
  notification: null,
};

function gameReducer(state, action) {
  switch (action.type) {
    case 'SET_PLAYER_INFO':
      return { ...state, username: action.username };

    case 'ROOM_CREATED':
    case 'ROOM_JOINED':
      return {
        ...state,
        roomCode: action.roomCode,
        playerId: action.playerId,
        room: action.room,
        screen: 'lobby',
        hasSubmitted: false,
        submittedNumber: null,
        lastResult: null,
        chatMessages: action.room?.chat || [],
      };

    case 'UPDATE_ROOM':
      return { ...state, room: action.room };

    case 'GAME_STARTED':
      return {
        ...state,
        screen: 'game',
        room: action.room,
        currentRound: action.round,
        hasSubmitted: false,
        submittedNumber: null,
        lastResult: null,
        timeLeft: null,
      };

    case 'NEXT_ROUND':
      return {
        ...state,
        screen: 'game',
        currentRound: action.round,
        room: action.room,
        hasSubmitted: false,
        submittedNumber: null,
        lastResult: null,
        timeLeft: null,
      };

    case 'TIMER_UPDATE':
      return { ...state, timeLeft: action.timeLeft, totalTime: action.total };

    case 'NUMBER_SUBMITTED':
      return { ...state, hasSubmitted: true, submittedNumber: action.number };

    case 'REVEAL_RESULTS':
      return {
        ...state,
        screen: 'results',
        lastResult: action.result,
        room: action.room,
      };

    case 'GAME_OVER':
      return {
        ...state,
        screen: 'gameover',
        room: action.room,
        lastResult: null,
      };

    case 'CHAT_MESSAGE':
      return {
        ...state,
        chatMessages: [...state.chatMessages.slice(-99), action.message],
      };

    case 'NOTIFICATION':
      return { ...state, notification: action.message };

    case 'CLEAR_NOTIFICATION':
      return { ...state, notification: null };

    case 'RESET':
      return { ...INITIAL_STATE, username: state.username };

    default:
      return state;
  }
}

export function GameProvider({ children }) {
  const [state, dispatch] = useReducer(gameReducer, INITIAL_STATE);

  const actions = {
    setPlayerInfo: useCallback((username) =>
      dispatch({ type: 'SET_PLAYER_INFO', username }), []),
    roomCreated: useCallback((data) =>
      dispatch({ type: 'ROOM_CREATED', ...data }), []),
    roomJoined: useCallback((data) =>
      dispatch({ type: 'ROOM_JOINED', ...data }), []),
    updateRoom: useCallback((room) =>
      dispatch({ type: 'UPDATE_ROOM', room }), []),
    gameStarted: useCallback((data) =>
      dispatch({ type: 'GAME_STARTED', ...data }), []),
    nextRound: useCallback((data) =>
      dispatch({ type: 'NEXT_ROUND', ...data }), []),
    timerUpdate: useCallback((data) =>
      dispatch({ type: 'TIMER_UPDATE', ...data }), []),
    numberSubmitted: useCallback((number) =>
      dispatch({ type: 'NUMBER_SUBMITTED', number }), []),
    revealResults: useCallback((data) =>
      dispatch({ type: 'REVEAL_RESULTS', ...data }), []),
    gameOver: useCallback((data) =>
      dispatch({ type: 'GAME_OVER', ...data }), []),
    addChat: useCallback((message) =>
      dispatch({ type: 'CHAT_MESSAGE', message }), []),
    notify: useCallback((message) =>
      dispatch({ type: 'NOTIFICATION', message }), []),
    reset: useCallback(() =>
      dispatch({ type: 'RESET' }), []),
  };

  return (
    <GameContext.Provider value={{ state, actions }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  return useContext(GameContext);
}
