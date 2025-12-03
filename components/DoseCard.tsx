

import React from 'react';
import { Dose, IntakeStatus } from '../types';
import Button from './Button';
import { PillIcon } from './Icons';
import { cleanMedicineName, formatTime } from '../utils';
import MedicineCard from './MedicineCard';

interface DoseCardProps {
    dose: Dose;
    onAction: (medId: string, time: string, status: IntakeStatus) => void;
    onSnooze: (medId: string, time: string) => void;
    onDetails: (dose: Dose) => void;
    isPending: boolean;
    isReadOnly?: boolean;
}

const DoseCard: React.FC<DoseCardProps> = ({ dose, onAction, onSnooze, onDetails, isPending, isReadOnly = false }) => {
    const accentColor = dose.colorHex; // Can be undefined now

    const footerContent = !isReadOnly && (
        <div className="flex flex-wrap items-center gap-2 w-full mt-2">
            {dose.snoozedUntil && (
                <p className="text-xs text-text-muted dark:text-gray-400 mr-auto w-full mb-2">
                    Snoozed until {dose.snoozedUntil.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}
                </p>
            )}
            <div className="flex items-center gap-2 ml-auto w-full justify-end">
                <button 
                    onClick={(e) => { e.stopPropagation(); onSnooze(dose.medId, dose.time); }}
                    style={{
                        backgroundColor: 'transparent',
                        color: '#6B7280',
                        padding: '8px 16px',
                        fontSize: '13px',
                        fontWeight: '600',
                        borderRadius: '50px',
                        border: '1px solid #D1D5DB',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                    className="hover:bg-gray-50 active:scale-95 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                    Snooze
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onAction(dose.medId, dose.time, 'skipped'); }}
                    style={{
                        backgroundColor: 'transparent',
                        color: '#6B7280',
                        padding: '8px 16px',
                        fontSize: '13px',
                        fontWeight: '600',
                        borderRadius: '50px',
                        border: '1px solid #D1D5DB',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                    className="hover:bg-gray-50 active:scale-95 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                    Skip
                </button>
                <button 
                    onClick={(e) => { e.stopPropagation(); onAction(dose.medId, dose.time, 'taken'); }}
                    style={{
                        backgroundColor: '#2F3A4A',
                        color: '#ffffff',
                        padding: '8px 24px',
                        fontSize: '13px',
                        fontWeight: '600',
                        borderRadius: '50px',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                    className="shadow-md hover:opacity-90 active:scale-95"
                >
                    Take
                </button>
            </div>
        </div>
    );

    return (
        <MedicineCard
            accentColor={accentColor}
            footer={footerContent}
            style={{
                opacity: isPending ? 0.5 : 1,
                pointerEvents: isPending ? 'none' : 'auto',
            }}
        >
            <div className="flex items-center min-w-0 gap-4">
                {/* Removed Pill Icon */}
                <div className="min-w-0 cursor-pointer" onClick={() => onDetails(dose)}>
                    <p className="font-bold text-base truncate">{cleanMedicineName(dose.name)}</p>
                    <p className="text-sm text-text-muted dark:text-gray-400 truncate">
                        {dose.dosage}
                        {dose.form && <span> • {dose.form}</span>}
                    </p>
                    <p className="text-xs text-text-muted mt-1">Scheduled at {formatTime(dose.time)}</p>
                </div>
            </div>
        </MedicineCard>
    );
};

export default DoseCard;
