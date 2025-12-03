

import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  variant?: 'floating' | 'classic' | 'underline';
}

const Input: React.FC<InputProps> = ({ label, id, error, className, type, variant = 'floating', style, ...props }) => {
  const [isFocused, setIsFocused] = React.useState(false);
  const hasValue = React.useMemo(() => props.value != null && props.value !== '', [props.value]);

  if (variant === 'classic') {
    return (
      <div className="w-full">
        {label && <label htmlFor={id} style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem', fontFamily: 'Arial, Helvetica, sans-serif' }}>{label}</label>}
        <input
          id={id}
          type={type}
          {...props}
          style={{ 
            fontFamily: 'Arial, Helvetica, sans-serif',
            width: '100%',
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            border: '1px solid #E4DECF',
            backgroundColor: 'white',
            boxSizing: 'border-box',
            ...style
          }}
          className={className || ''}
        />
        {error && <p className="mt-1 text-sm text-danger">{error}</p>}
      </div>
    );
  }

  if (variant === 'underline') {
    return (
      <div className="w-full mt-4 relative" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
        {label && <label htmlFor={id} style={{ display: 'block', fontWeight: 700, color: '#2F3A4A', marginBottom: 6 }}>{label}</label>}
        <input
          id={id}
          type={type}
          {...props}
          className={`block w-full px-0 py-2 bg-transparent border-b border-gray-500 text-text-primary sm:text-sm ${className || ''}`}
          style={{ borderRadius: 0 }}
        />
        {type === 'date' && (
          <div className="absolute right-0 top-8 text-text-muted pointer-events-none">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          </div>
        )}
        {error && <p className="mt-1 text-sm text-danger dark:text-red-400">{error}</p>}
      </div>
    );
  }

  const baseClasses = "block w-full px-4 py-3 bg-gray-100 dark:bg-gray-700 border border-transparent rounded-lg placeholder-transparent focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-transparent transition-all duration-200 text-text-primary dark:text-gray-200 sm:text-sm";
  const errorClasses = "border-danger focus:ring-danger";
  const labelClasses = `absolute left-4 transition-all duration-200 text-sm pointer-events-none
    ${(isFocused || hasValue) 
      ? '-top-6 text-accent-blue dark:text-accent-blue text-xs font-medium' 
      : 'top-3.5 text-text-muted dark:text-gray-400'}
  `;

  return (
    <div className="w-full relative mt-6">
      <input
        id={id}
        className={`${baseClasses} ${error ? errorClasses : ''} ${className}`}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        type={type}
        {...props}
        placeholder={label} // Use label as placeholder for accessibility
      />
      <label htmlFor={id} className={`${labelClasses} ${(isFocused || hasValue) ? 'opacity-100' : 'opacity-0'}`}>
        {label}
      </label>
      {type === 'date' && (
        <div className="absolute right-0 top-2 text-text-muted pointer-events-none">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
            <line x1="16" y1="2" x2="16" y2="6"></line>
            <line x1="8" y1="2" x2="8" y2="6"></line>
            <line x1="3" y1="10" x2="21" y2="10"></line>
          </svg>
        </div>
      )}
      {error && <p className="mt-1 text-sm text-danger dark:text-red-400">{error}</p>}
    </div>
  );
};

export default Input;