import React, { useState, useRef, useEffect, useCallback } from 'react';
import { MedicineCatalogItem } from '../types';
import { cleanMedicineName } from '../utils';

interface AutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (item: MedicineCatalogItem) => void;
  onFocus?: () => void;
  suggestions: MedicineCatalogItem[];
  isLoading: boolean;
  label: string;
  placeholder?: string;
  error?: string;
}

const IS_DEBUG_ENABLED = () => sessionStorage.getItem('medtodo_debug') === 'true';
const TOGGLE_DEBUG = () => {
    if (IS_DEBUG_ENABLED()) {
        sessionStorage.removeItem('medtodo_debug');
        alert('MedTodo Debug OFF');
    } else {
        sessionStorage.setItem('medtodo_debug', 'true');
        alert('MedTodo Debug ON: Check browser console for suggestion details.');
    }
};

const AutocompleteInput: React.FC<AutocompleteInputProps> = ({
  value,
  onChange,
  onSelect,
  onFocus,
  suggestions,
  isLoading,
  label,
  placeholder,
  error
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLLabelElement>(null);
  const pressTimer = useRef<number | undefined>();

  const handlePressStart = useCallback(() => {
    // FIX: Pass the function reference `TOGGLE_DEBUG` to setTimeout instead of calling it.
    // Calling `TOGGLE_DEBUG()` passes its return value (undefined), which caused the timeout to fail.
    pressTimer.current = window.setTimeout(TOGGLE_DEBUG, 1000); // 1-second long press
  }, []);

  const handlePressEnd = useCallback(() => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
    }
  }, []);

  useEffect(() => {
    const labelEl = labelRef.current;
    if (labelEl) {
        labelEl.addEventListener('mousedown', handlePressStart);
        labelEl.addEventListener('mouseup', handlePressEnd);
        labelEl.addEventListener('mouseleave', handlePressEnd);
        labelEl.addEventListener('touchstart', handlePressStart, { passive: true });
        labelEl.addEventListener('touchend', handlePressEnd);
    }
    return () => {
        if (labelEl) {
          labelEl.removeEventListener('mousedown', handlePressStart);
          labelEl.removeEventListener('mouseup', handlePressEnd);
          labelEl.removeEventListener('mouseleave', handlePressEnd);
          labelEl.removeEventListener('touchstart', handlePressStart);
          labelEl.removeEventListener('touchend', handlePressEnd);
        }
    }
  }, [handlePressStart, handlePressEnd]);


  useEffect(() => {
    setIsOpen(suggestions.length > 0);
    setActiveIndex(suggestions.findIndex(s => !s.isCustomEntry)); // Default to first non-custom entry

    if (IS_DEBUG_ENABLED() && value.length > 1) {
        console.group(`[Debug] Suggestions for: "${value}"`);
        suggestions.forEach((suggestion, index) => {
            if (suggestion.isCustomEntry) {
                console.log(`- ${suggestion.name}`);
            } else {
                console.log(`${index + 1}. ${suggestion.name}`, {
                    matchType: suggestion.debug_matchType || 'recent',
                    score: suggestion.debug_score,
                    tier: suggestion.tier,
                    rank: suggestion.rank,
                });
            }
        });
        console.groupEnd();
    }
  }, [suggestions, value]);
  
  const handleSelect = useCallback((item: MedicineCatalogItem) => {
      onSelect(item);
      setIsOpen(false);
  }, [onSelect]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        handleSelect(suggestions[activeIndex]);
      } else {
         const customEntry = suggestions.find(s => s.isCustomEntry);
         if (customEntry) handleSelect(customEntry);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative w-full" ref={containerRef}>
  <label ref={labelRef} htmlFor="autocomplete-input" style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem', fontFamily: 'Arial, Helvetica, sans-serif' }}>{label}</label>
      <input
        id="autocomplete-input"
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => {
          onFocus?.();
          setIsOpen(suggestions.length > 0);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        style={{
          width: '100%',
          padding: '0.75rem 1rem',
          borderRadius: '0.5rem',
          border: '1px solid #E4DECF',
          backgroundColor: 'white',
          fontFamily: 'Arial, Helvetica, sans-serif',
          boxSizing: 'border-box'
        }}
        className={`${error ? 'border-red-500' : ''}`}
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={isOpen}
      />
      {error && <p className="mt-1 text-sm text-danger dark:text-red-400">{error}</p>}
      {isOpen && (
        <ul role="listbox" className="absolute z-10 w-full mt-1 bg-surface-1 dark:bg-gray-800 border border-border-hairline dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`suggestion-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault(); // Prevent input blur
                handleSelect(suggestion);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`px-4 py-2 cursor-pointer ${
                index === activeIndex ? 'bg-accent-blue/10 text-accent-blue' : 'text-text-primary dark:text-gray-100'
              } hover:bg-accent-blue/10`}
            >
              <span>{cleanMedicineName(suggestion.name)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AutocompleteInput;