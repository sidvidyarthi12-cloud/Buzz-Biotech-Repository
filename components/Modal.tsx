

import React, { ReactNode } from 'react';
import { XIcon } from './Icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, maxWidth = 'lg' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`relative w-full m-4 bg-background dark:bg-gray-800 rounded-3xl shadow-2xl ${
          maxWidth === 'sm' ? 'max-w-sm' :
          maxWidth === 'md' ? 'max-w-md' :
          maxWidth === 'lg' ? 'max-w-lg' :
          maxWidth === 'xl' ? 'max-w-xl' :
          'max-w-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-border-hairline dark:border-gray-700">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-surface-2 hover:bg-gray-100 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-600 transition-colors"
            aria-label="Close"
          >
            <XIcon />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Modal;