import React from 'react';

interface MedicineCardProps {
    accentColor?: string;
    actions?: React.ReactNode;
    footer?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
}

const MedicineCard: React.FC<MedicineCardProps> = ({
    accentColor,
    actions,
    footer,
    children,
    className = '',
    style = {},
}) => {
    return (
        <div
            className={`bg-surface-1 dark:bg-gray-800 shadow flex flex-col ${className}`}
            style={{
                border: '1px solid var(--color-border-hairline)',
                borderLeft: accentColor ? `8px solid ${accentColor}` : 'none', // Only show thick border if color exists
                borderRadius: 'var(--radius-2xl)',
                padding: '1rem 1.25rem',
                ...style,
            }}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">{children}</div>
                {actions && (
                    <div className="flex items-center gap-2 shrink-0">
                        {actions}
                    </div>
                )}
            </div>
            {footer && (
                <div className="mt-3">
                    {footer}
                </div>
            )}
        </div>
    );
};

export default MedicineCard;
