import React from 'react';
import { createPortal } from 'react-dom';
import { Medicine } from '../types';
import { cleanMedicineName, formatTime } from '../utils';

interface DoseDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: Medicine;
  onEdit: (medId: string) => void;
}

const DoseDetailsModal: React.FC<DoseDetailsModalProps> = ({ isOpen, onClose, medicine, onEdit }) => {

  const scheduleText = () => {
    let text = `Takes this ${medicine.scheduleType === 'daily' ? 'every day' : `every ${medicine.scheduleType.slice(0, -2)}`}`;
    if (medicine.scheduleType === 'weekly' && medicine.weekdays && medicine.weekdays.length > 0) {
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      text += ` on ${medicine.weekdays.map(d => days[d]).join(', ')}`;
    } else if (medicine.scheduleType === 'monthly' && medicine.monthdays && medicine.monthdays.length > 0) {
        text += ` on day(s) ${medicine.monthdays.join(', ')}`
    }
    text += ` at ${medicine.times.map(formatTime).join(', ')}.`;
    return text;
  };

  if (!isOpen) return null;

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 9998,
          animation: 'fadeIn 0.2s ease-out'
        }}
      />

      {/* Modal Content - Slide up from bottom */}
      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: '80px', // Above bottom nav
          zIndex: 9999,
          padding: '0 16px 16px 16px',
          animation: 'slideUp 0.3s ease-out',
          pointerEvents: 'none'
        }}
      >
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.15)',
            maxWidth: '400px',
            margin: '0 auto',
            pointerEvents: 'auto'
          }}
          className="dark:bg-gray-800"
        >
          {/* Header */}
          <div style={{ marginBottom: '20px', textAlign: 'center' }}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: 700,
              color: '#111827',
              marginBottom: '4px'
            }}
            className="dark:text-white"
            >
              {cleanMedicineName(medicine.name)}
            </h3>
            <p style={{ fontSize: '16px', color: '#6B7280' }} className="dark:text-gray-400">
                {medicine.dosage} {medicine.form}
            </p>
          </div>

          {/* Content */}
          <div style={{ marginBottom: '24px' }} className="space-y-4">
             <div>
                <p style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: '4px' }}>
                    Schedule
                </p>
                <p style={{ fontSize: '15px', color: '#374151', lineHeight: '1.5' }} className="dark:text-gray-200">
                    {scheduleText()}
                </p>
             </div>

             {medicine.instructions && (
                 <div>
                    <p style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: '4px' }}>
                        Instructions
                    </p>
                    <p style={{ fontSize: '15px', color: '#374151', lineHeight: '1.5' }} className="dark:text-gray-200">
                        {medicine.instructions}
                    </p>
                 </div>
             )}

             {/* Refill Tracking Info */}
             {medicine.quantity_on_hand !== undefined && (
                 <div>
                    <p style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', color: '#9CA3AF', marginBottom: '4px' }}>
                        Refill Tracking
                    </p>
                    <div style={{ fontSize: '15px', color: '#374151', lineHeight: '1.5' }} className="dark:text-gray-200">
                        <p>Quantity on hand: {medicine.quantity_on_hand}</p>
                        <p>Daily dose: {medicine.daily_dose}</p>
                        {medicine.quantity_on_hand !== undefined && medicine.daily_dose && (
                            <p className="font-medium text-blue-600 dark:text-blue-400 mt-1">
                                Days until refill: {Math.floor(medicine.quantity_on_hand / medicine.daily_dose)}
                            </p>
                        )}
                    </div>
                 </div>
             )}
          </div>

          {/* Action Buttons */}
          <div style={{ 
            display: 'flex', 
            gap: '12px', 
            width: '100%', 
            justifyContent: 'center'
          }}>
            <button
              onClick={onClose}
              style={{
                backgroundColor: 'transparent',
                color: '#6B7280',
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '50px',
                border: '1px solid #D1D5DB',
                cursor: 'pointer',
                flex: 1,
                transition: 'all 0.2s'
              }}
              className="hover:opacity-70 active:scale-95 dark:border-gray-600 dark:text-gray-300"
            >
              Close
            </button>
            <button
              onClick={() => onEdit(medicine.id)}
              style={{
                backgroundColor: '#2F3A4A',
                color: '#ffffff',
                padding: '12px 24px',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '50px',
                border: 'none',
                cursor: 'pointer',
                flex: 1,
                transition: 'all 0.2s'
              }}
              className="shadow-xl hover:opacity-90 active:scale-95"
            >
              Edit
            </button>
          </div>
        </div>
      </div>

      {/* Animations */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideUp {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}} />
    </>,
    document.body
  );
};

export default DoseDetailsModal;
