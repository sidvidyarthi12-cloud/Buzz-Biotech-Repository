import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface TimePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (time: string) => void;
  initialValue?: string;
}

const TimePickerModal: React.FC<TimePickerModalProps> = ({ isOpen, onClose, onSave, initialValue = '01:00 AM' }) => {
  const [hour, setHour] = useState(1);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  const minuteOptions = [0, 15, 30, 45];

  const normalizeMinute = (value: number) => {
    const index = Math.min(
      Math.max(Math.round(value / 15), 0),
      minuteOptions.length - 1
    );
    return minuteOptions[index];
  };

  const getMinuteIndex = (value: number) => {
    const idx = minuteOptions.indexOf(value);
    return idx === -1 ? 0 : idx;
  };

  const hourRef = useRef<HTMLDivElement>(null);
  const minuteRef = useRef<HTMLDivElement>(null);
  const periodRef = useRef<HTMLDivElement>(null);
  
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialValue) {
      // Try 12-hour format first (HH:MM AM/PM)
      const match12 = initialValue.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
      if (match12) {
        setHour(parseInt(match12[1]));
        setMinute(normalizeMinute(parseInt(match12[2])));
        setPeriod(match12[3].toUpperCase() as 'AM' | 'PM');
      } else {
        // Try 24-hour format (HH:MM)
        const match24 = initialValue.match(/(\d{1,2}):(\d{2})/);
        if (match24) {
          const hour24 = parseInt(match24[1]);
          const min = parseInt(match24[2]);
          
          // Convert 24-hour to 12-hour format for display
          if (hour24 === 0) {
            setHour(12);
            setPeriod('AM');
          } else if (hour24 < 12) {
            setHour(hour24);
            setPeriod('AM');
          } else if (hour24 === 12) {
            setHour(12);
            setPeriod('PM');
          } else {
            setHour(hour24 - 12);
            setPeriod('PM');
          }
          setMinute(normalizeMinute(min));
        }
      }
    }
  }, [initialValue, isOpen]);

  // Scroll to selected value when modal opens or values change
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        scrollToValue(hourRef, hour - 1, 40); // hour - 1 because hours are 1-12 but indices are 0-11
        scrollToValue(minuteRef, getMinuteIndex(minute), 40);
        scrollToValue(periodRef, period === 'AM' ? 0 : 1, 40);
      }, 100);
    }
  }, [isOpen, hour, minute, period]);

  const scrollToValue = (ref: React.RefObject<HTMLDivElement>, value: number, itemHeight: number) => {
    if (ref.current) {
      const scrollTop = value * itemHeight;
      ref.current.scrollTo({ top: scrollTop, behavior: 'smooth' });
    }
  };

  const handleScroll = (
    ref: React.RefObject<HTMLDivElement>,
    setter: (value: any) => void,
    maxValue: number,
    itemHeight: number = 40,
    isPeriod: boolean = false,
    isHour: boolean = false,
    valueResolver?: (index: number) => any
  ) => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      if (ref.current) {
        const scrollTop = ref.current.scrollTop;
        const index = Math.round(scrollTop / itemHeight);
        const clampedIndex = Math.max(0, Math.min(index, maxValue));
        
        if (valueResolver) {
          setter(valueResolver(clampedIndex));
        } else if (isPeriod) {
          setter(clampedIndex === 0 ? 'AM' : 'PM');
        } else if (isHour) {
          setter(clampedIndex + 1); // Add 1 because hours are 1-12, not 0-11
        } else {
          setter(clampedIndex);
        }
        
        // Snap to the exact position
        scrollToValue(ref, clampedIndex, itemHeight);
      }
    }, 150);
  };

  const handleSave = () => {
    const formattedHour = hour.toString().padStart(2, '0');
    const formattedMinute = minute.toString().padStart(2, '0');
    const timeString = `${formattedHour}:${formattedMinute} ${period}`;
    onSave(timeString);
    onClose();
  };

  const hours = Array.from({ length: 12 }, (_, i) => i + 1);
  const minutes = minuteOptions;

  const pickerItemStyle = {
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
    cursor: 'pointer',
    transition: 'all 0.2s',
  };

  const selectedItemStyle = {
    ...pickerItemStyle,
    fontWeight: '600',
    fontSize: '24px',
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

      {/* Snackbar from bottom - above bottom nav */}
      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: '80px', // Above bottom nav
          zIndex: 9999,
          padding: '0 16px 16px 16px',
          animation: 'slideUp 0.3s ease-out',
          pointerEvents: 'none' // Allow clicks through the padding
        }}
      >
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '20px',
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.15)',
            maxWidth: '400px',
            margin: '0 auto',
            pointerEvents: 'auto' // Re-enable clicks on the content
          }}
          className="dark:bg-gray-800"
        >
          {/* Header */}
          <div style={{ marginBottom: '16px', textAlign: 'center' }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: 700,
              color: '#111827',
              margin: 0
            }}
            className="dark:text-white"
            >
              Set Time
            </h3>
          </div>

          {/* iOS-style Picker */}
          <div style={{ 
            position: 'relative',
            display: 'flex',
            gap: '8px',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px 0'
          }}>
            {/* Selection indicator bar */}
            <div style={{
              position: 'absolute',
              top: '50%',
            left: '0',
            right: '0',
            height: '40px',
            transform: 'translateY(-50%)',
            backgroundColor: 'rgba(0, 0, 0, 0.05)',
            borderTop: '1px solid rgba(0, 0, 0, 0.1)',
            borderBottom: '1px solid rgba(0, 0, 0, 0.1)',
            pointerEvents: 'none',
            zIndex: 1
          }} />

          {/* Hour Picker */}
          <div
            ref={hourRef}
            onScroll={() => handleScroll(hourRef, setHour, 11, 40, false, true)}
            style={{
              height: '200px',
              overflowY: 'scroll',
              scrollSnapType: 'y mandatory',
              WebkitOverflowScrolling: 'touch',
              width: '80px',
              position: 'relative',
              zIndex: 2,
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            className="hide-scrollbar"
          >
            <div style={{ height: '80px' }} /> {/* Top padding */}
            {hours.map((h, idx) => (
              <div
                key={h}
                data-value={h}
                style={h === hour ? selectedItemStyle : pickerItemStyle}
                onClick={() => {
                  setHour(h);
                  scrollToValue(hourRef, idx, 40);
                }}
              >
                {h}
              </div>
            ))}
            <div style={{ height: '80px' }} /> {/* Bottom padding */}
          </div>

          <div style={{ fontSize: '24px', fontWeight: '600', zIndex: 2 }}>:</div>

          {/* Minute Picker */}
          <div
            ref={minuteRef}
            onScroll={() => handleScroll(minuteRef, setMinute, minutes.length - 1, 40, false, false, (index) => minutes[index])}
            style={{
              height: '200px',
              overflowY: 'scroll',
              scrollSnapType: 'y mandatory',
              WebkitOverflowScrolling: 'touch',
              width: '80px',
              position: 'relative',
              zIndex: 2,
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            className="hide-scrollbar"
          >
            <div style={{ height: '80px' }} /> {/* Top padding */}
            {minutes.map((m, index) => (
              <div
                key={m}
                data-value={m}
                style={m === minute ? selectedItemStyle : pickerItemStyle}
                onClick={() => {
                  setMinute(m);
                  scrollToValue(minuteRef, index, 40);
                }}
              >
                {m.toString().padStart(2, '0')}
              </div>
            ))}
            <div style={{ height: '80px' }} /> {/* Bottom padding */}
          </div>

          {/* Period Picker */}
          <div
            ref={periodRef}
            onScroll={() => handleScroll(periodRef, setPeriod, 1, 40, true)}
            style={{
              height: '200px',
              overflowY: 'scroll',
              scrollSnapType: 'y mandatory',
              WebkitOverflowScrolling: 'touch',
              width: '80px',
              position: 'relative',
              zIndex: 2,
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            className="hide-scrollbar"
          >
            <div style={{ height: '80px' }} /> {/* Top padding */}
            <div
              data-value="AM"
              style={period === 'AM' ? selectedItemStyle : pickerItemStyle}
              onClick={() => {
                setPeriod('AM');
                scrollToValue(periodRef, 0, 40);
              }}
            >
              AM
            </div>
            <div
              data-value="PM"
              style={period === 'PM' ? selectedItemStyle : pickerItemStyle}
              onClick={() => {
                setPeriod('PM');
                scrollToValue(periodRef, 1, 40);
              }}
            >
              PM
            </div>
            <div style={{ height: '80px' }} /> {/* Bottom padding */}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ 
          display: 'flex', 
          gap: '12px', 
          width: '100%', 
          paddingTop: '16px',
          justifyContent: 'center'
        }}>
          <button
            onClick={onClose}
            style={{
              backgroundColor: 'transparent',
              color: '#6B7280',
              padding: '12px 32px',
              fontSize: '14px',
              fontWeight: '600',
              borderRadius: '50px',
              border: '1px solid #D1D5DB',
              cursor: 'pointer',
              minWidth: '120px',
              transition: 'all 0.2s'
            }}
            className="hover:opacity-70 active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            style={{
              backgroundColor: '#2F3A4A',
              color: '#ffffff',
              padding: '12px 32px',
              fontSize: '14px',
              fontWeight: '600',
              borderRadius: '50px',
              border: 'none',
              cursor: 'pointer',
              minWidth: '120px',
              transition: 'all 0.2s'
            }}
            className="shadow-xl hover:opacity-90 active:scale-95"
          >
            Save
          </button>
        </div>
      </div>

      {/* Animations and Styles */}
      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }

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
    </div>
    </>,
    document.body
  );
};

export default TimePickerModal;
