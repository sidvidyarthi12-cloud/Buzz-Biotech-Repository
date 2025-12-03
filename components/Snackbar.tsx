

import React, { useEffect } from 'react';

interface SnackbarProps {
  message: string;
  onUndo?: () => void;
  onClose: () => void;
  duration?: number;
}

const Snackbar: React.FC<SnackbarProps> = ({ message, onUndo, onClose, duration = 3000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const handleUndo = () => {
    if (onUndo) {
      onUndo();
    }
    onClose();
  };

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 w-auto max-w-sm p-4 bg-primary dark:bg-surface-1 text-white dark:text-text-primary rounded-lg shadow-lg flex items-center justify-between z-50 border-t border-accent-gold">
      <span>{message}</span>
      {onUndo && (
        <button
          onClick={handleUndo}
          className="ml-4 font-bold uppercase text-sm text-accent-gold hover:underline"
        >
          Undo
        </button>
      )}
    </div>
  );
};

export default Snackbar;