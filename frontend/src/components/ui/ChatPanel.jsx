/**
 * ChatPanel
 * Real-time chat for lobby and game
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../../context/SocketContext';
import { useGame } from '../../context/GameContext';

export default function ChatPanel() {
  const { socket } = useSocket();
  const { state } = useGame();
  const { chatMessages, roomCode, playerId } = state;
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const sendMessage = () => {
    const trimmed = input.trim();
    if (!trimmed || !roomCode) return;
    socket.emit('chat_message', { roomCode, playerId, message: trimmed });
    setInput('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[300px] lg:h-screen">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex-shrink-0">
        <h3 className="font-display font-semibold text-sm">
          Chat <span className="text-muted font-normal">({chatMessages.length})</span>
        </h3>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1 min-h-0">
        {chatMessages.length === 0 && (
          <p className="text-muted text-xs text-center py-8">No messages yet. Say hi! 👋</p>
        )}
        <AnimatePresence initial={false}>
          {chatMessages.map((msg) => {
            const isMe = msg.playerId === playerId;
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-baseline gap-1.5 mb-0.5">
                  <span className={`text-xs font-display font-semibold ${isMe ? 'text-primary-light' : 'text-muted'}`}>
                    {isMe ? 'You' : msg.username}
                  </span>
                  <span className="text-xs text-muted/50 font-mono">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm font-body break-words ${
                  isMe
                    ? 'bg-primary/20 text-white rounded-tr-sm'
                    : 'bg-card text-white/90 rounded-tl-sm'
                }`}>
                  {msg.message}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-3 border-t border-border flex-shrink-0">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Say something…"
            maxLength={200}
            className="flex-1 bg-surface border border-border rounded-xl px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-primary/50 transition-colors"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center text-sm hover:bg-primary-light transition-colors disabled:opacity-30 flex-shrink-0"
          >
            ➤
          </button>
        </div>
      </div>
    </div>
  );
}
