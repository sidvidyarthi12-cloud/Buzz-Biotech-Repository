

import React from 'react';
import { PillIcon, PlusIcon } from './Icons';

interface TabsProps<T extends string> {
  tabs: { id: T; label: string }[];
  activeTab: T;
  onTabClick: (tabId: T) => void;
  className?: string;
}

const Tabs = <T extends string,>({ tabs, activeTab, onTabClick, className }: TabsProps<T>) => {
  return (
    <div className={`flex ${className}`}>
      <nav 
        className="flex w-full gap-4 overflow-x-auto hide-scrollbar" 
        role="tablist" 
        aria-label="Tabs" 
        style={{ 
          borderBottom: '1px solid var(--color-border-hairline)',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none'
        }}
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isAddTab = String(tab.id).toLowerCase() === 'add';
          const isMedicinesTab = String(tab.id).toLowerCase() === 'edit';
          
          // Get icon and label based on tab type
          let icon = null;
          let displayLabel = tab.label;
          
          if (isMedicinesTab) {
            icon = <PillIcon />;
            displayLabel = 'Medicines';
          } else if (isAddTab) {
            icon = <PlusIcon />;
            displayLabel = 'Add';
          }
          
          return (
            <button
              key={tab.id}
              role="tab"
              onClick={() => onTabClick(tab.id)}
              aria-selected={isActive}
              className="transition-colors duration-200 whitespace-nowrap flex-shrink-0"
              style={{
                flex: tabs.length > 4 ? '0 0 25%' : 1, // If > 4 tabs, each takes 25% width (scrollable). Else, equal width.
                padding: '12px 8px 12px 8px',
                fontFamily: 'Arial, Helvetica, sans-serif',
                fontSize: '0.75rem',
                fontWeight: isActive ? 600 : 400,
                background: 'transparent',
                border: 'none',
                color: isActive ? 'var(--color-accent-gold)' : 'var(--color-text-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
                borderBottom: isActive ? '2px solid var(--color-accent-gold)' : '2px solid transparent',
                transition: 'all 200ms ease'
              }}
            >
              {icon && (
                <div style={{ 
                  width: '24px', 
                  height: '24px',
                  color: isActive ? 'var(--color-accent-gold)' : 'var(--color-text-muted)',
                  transition: 'color 200ms ease'
                }}>
                  {icon}
                </div>
              )}
              <span style={{ 
                marginTop: icon ? '2px' : '0',
                color: isActive ? 'var(--color-accent-gold)' : 'var(--color-text-muted)',
                transition: 'color 200ms ease'
              }}>
                {displayLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Tabs;