import React, { useState } from 'react';
import { ClockIcon, TrashIcon } from './Icons';
import TimePickerModal from './TimePickerModal';

interface TimeControlProps {
  value: string;
  onChange: (value: string) => void;
  onRemove?: () => void;
  showRemove?: boolean;
}

const TimeControl: React.FC<TimeControlProps> = ({ 
  value, 
  onChange, 
  onRemove,
  showRemove = true
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleTimeChange = (newTime: string) => {
    onChange(newTime);
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #666', borderRadius: 6, padding: '6px 8px', background: '#fff', fontFamily: 'Arial, Helvetica, sans-serif' }}>
        <button 
          type="button" 
          onClick={() => setIsModalOpen(true)} 
          style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <ClockIcon className="w-4 h-4 text-gray-500" />
          <span style={{ fontFamily: 'monospace', fontSize: 14, color: '#000' }}>
            {value || 'Set time'}
          </span>
        </button>
        {showRemove && onRemove && (
          <>
            <div style={{ width: 1, height: 20, background: '#999', margin: '0 8px' }} />
            <button
              type="button"
              onClick={onRemove}
              style={{ border: 'none', background: 'transparent', padding: 4, cursor: 'pointer' }}
              aria-label="Remove time"
            >
              <TrashIcon className="w-4 h-4 text-gray-700" />
            </button>
          </>
        )}
      </div>

      <TimePickerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleTimeChange}
        initialValue={value}
      />
    </>
  );
};

export default TimeControl;