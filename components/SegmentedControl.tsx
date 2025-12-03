import React from 'react';

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  name?: string;
}

const SegmentedControl = <T extends string>({ 
  options, 
  value, 
  onChange, 
  name 
}: SegmentedControlProps<T>) => {
  return (
    <div style={{ display: 'flex', border: '1px solid #999', borderRadius: 4, overflow: 'hidden', fontFamily: 'Arial, Helvetica, sans-serif' }}>
      {options.map((option, idx) => {
        const isActive = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            style={{
              flex: 1,
              padding: '8px 10px',
              background: isActive ? '#f7f7f7' : '#e6e6e6',
              borderRight: idx < options.length - 1 ? '1px solid #999' : 'none',
              fontWeight: isActive ? 700 : 400,
              color: isActive ? '#000' : '#666',
              cursor: 'pointer'
            }}
            role="radio"
            aria-checked={isActive}
            name={name}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;