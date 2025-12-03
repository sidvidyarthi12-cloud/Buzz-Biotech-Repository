import React, { useState, useEffect, useRef } from 'react';
import { useCare } from '../hooks/useCare';
import { useAuth } from '../hooks/useAuth';
import { PatientData } from '../types';

const ViewModeBanner: React.FC = () => {
    const {
        myPatients,
        isViewingAsCaregiver,
        viewedPatient,
        startViewingPatient,
        stopViewingPatient
    } = useCare();
    const { userData } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const currentViewerName = isViewingAsCaregiver ? viewedPatient?.name : "Me";

    const handleSelect = (patient: PatientData | null) => {
        if (patient) {
            startViewingPatient(patient);
        } else {
            stopViewingPatient();
        }
        setIsOpen(false);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    return (
        <div className="fixed top-0 left-0 right-0 z-20 bg-primary-dark text-white p-2 flex items-center justify-center shadow-lg h-12">
            <div ref={dropdownRef} className="relative inline-block text-left">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="inline-flex items-center justify-center px-3 py-1 bg-white/20 rounded-md text-sm font-semibold hover:bg-white/30 transition-colors focus:outline-none"
                >
                    Viewing: {currentViewerName}
                    <svg className="-mr-1 ml-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>

                {isOpen && (
                    <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 focus:outline-none">
                        <div className="py-1" role="menu" aria-orientation="vertical">
                            <button
                                onClick={() => handleSelect(null)}
                                className="w-full text-left block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                                role="menuitem"
                            >
                                Me ({userData?.displayName || 'My schedule'})
                            </button>
                            {myPatients.map(patient => (
                                <button
                                    key={patient.uid}
                                    onClick={() => handleSelect(patient)}
                                    className="w-full text-left block px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                                    role="menuitem"
                                >
                                    {patient.name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ViewModeBanner;