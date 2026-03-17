/**
 * ConnectionBanner
 * Shows a non-blocking banner when the socket drops and is reconnecting.
 * Renders nothing when connected.
 */

import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../../context/SocketContext';

export default function ConnectionBanner() {
  const { connected } = useSocket();

  return (
    <AnimatePresence>
      {!connected && (
        <motion.div
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-3
                     bg-warning/10 border-b border-warning/30 py-2.5 px-4 backdrop-blur-sm"
        >
          <span className="w-2 h-2 rounded-full bg-warning animate-pulse flex-shrink-0" />
          <p className="text-warning text-sm font-display font-medium">
            Reconnecting to server…
          </p>
          <span className="w-4 h-4 border-2 border-warning/30 border-t-warning rounded-full animate-spin flex-shrink-0" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
