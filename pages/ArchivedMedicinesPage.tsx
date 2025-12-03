
import React, { useState, useEffect, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Medicine } from '../types';
import { updateMedicine, deleteMedicine, onSnapshot } from '../services/firebase';
import Spinner from '../components/Spinner';
import ConfirmationModal from '../components/ConfirmationModal';
import Snackbar from '../components/Snackbar';
import { UnarchiveIcon, Trash2Icon } from '../components/Icons';
import { cleanMedicineName, describeSchedule } from '../utils';
import { triggerHaptic } from '../services/haptics';
import { logEvent } from '../services/monitoring';
import MedicineCard from '../components/MedicineCard';

type ActionType = 'unarchive' | 'delete';

const ArchivedMedicinesPage: React.FC = () => {
    const { user, userData } = useAuth();
    const [medicines, setMedicines] = useState<Medicine[]>([]);
    const [loading, setLoading] = useState(true);
    const [confirmAction, setConfirmAction] = useState<{ type: ActionType, medicine: Medicine } | null>(null);
    const [snackbar, setSnackbar] = useState<string | null>(null);

    useEffect(() => {
        if (!user?.uid || !userData) {
            setLoading(false);
            return;
        }
        
        setLoading(true);
        const unsubscribe = onSnapshot(
            user.uid, 
            (allMeds) => {
                const archivedMeds = allMeds.filter(med => med.archive).sort((a, b) => a.name.localeCompare(b.name));
                setMedicines(archivedMeds);
                setLoading(false);
            },
            (error) => {
                console.error('Failed to load archived medicines:', error);
                setMedicines([]);
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }, [user?.uid, userData]);

    const handleUnarchive = async (medicine: Medicine) => {
        if (!user) return;
        triggerHaptic();
        logEvent('medicine_unarchive', { medId: medicine.id.substring(0,5) });
        await updateMedicine(user.uid, medicine.id, { archive: false });
        setSnackbar(`"${cleanMedicineName(medicine.name)}" has been unarchived.`);
        setConfirmAction(null);
    };

    const handleDelete = async (medicine: Medicine) => {
        if (!user) return;
        triggerHaptic();
        logEvent('medicine_delete_permanent', { medId: medicine.id.substring(0,5) });
        await deleteMedicine(user.uid, medicine.id);
        setSnackbar(`"${cleanMedicineName(medicine.name)}" has been permanently deleted.`);
        setConfirmAction(null);
    }

    return (
        <div className="p-4">
            <NavLink to="/profile" className="text-accent-blue hover:underline mb-4 inline-block">&larr; Back to Profile</NavLink>
            <h1 className="text-3xl font-bold mb-4">Archived Medicines</h1>

            {loading ? <div className="flex justify-center mt-8"><Spinner/></div> :
            medicines.length > 0 ? (
                <div className="space-y-3">
                    {medicines.map(med => (
                        <MedicineCard
                            key={med.id}
                            accentColor={med.colorHex}
                            actions={
                                <div className="flex space-x-1">
                                    <button
                                        onClick={() => setConfirmAction({ type: 'unarchive', medicine: med })}
                                        className="p-3 text-gray-500 hover:text-green-500 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                        aria-label={`Unarchive ${cleanMedicineName(med.name)}`}
                                    >
                                        <UnarchiveIcon />
                                    </button>
                                    <button
                                        onClick={() => setConfirmAction({ type: 'delete', medicine: med })}
                                        className="p-3 text-gray-500 hover:text-danger rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                        aria-label={`Delete ${cleanMedicineName(med.name)}`}
                                    >
                                        <Trash2Icon />
                                    </button>
                                </div>
                            }
                        >
                            <div>
                                <p className="font-semibold">{cleanMedicineName(med.name)}</p>
                                <p className="text-sm text-text-muted">{med.dosage}</p>
                                <p className="text-xs text-text-muted mt-1">{describeSchedule(med)}</p>
                            </div>
                        </MedicineCard>
                    ))}
                </div>
            ) : (
                <p className="text-center text-text-muted mt-8">No archived medicines.</p>
            )}

            {confirmAction && (
                <ConfirmationModal
                    isOpen={!!confirmAction}
                    onClose={() => setConfirmAction(null)}
                    onConfirm={() => {
                        if (confirmAction.type === 'unarchive') handleUnarchive(confirmAction.medicine);
                        else handleDelete(confirmAction.medicine);
                    }}
                    title={`${confirmAction.type === 'unarchive' ? 'Unarchive' : 'Delete'} Medicine?`}
                    confirmText={confirmAction.type === 'unarchive' ? 'Unarchive' : 'Delete'}
                    variant={confirmAction.type === 'delete' ? 'danger' : 'primary'}
                >
                    {confirmAction.type === 'unarchive' ? (
                        <p>Are you sure you want to unarchive "{cleanMedicineName(confirmAction.medicine.name)}"? It will be moved back to your active medicines list.</p>
                    ) : (
                        <p>Are you sure you want to permanently delete "{cleanMedicineName(confirmAction.medicine.name)}"? This action cannot be undone.</p>
                    )}
                </ConfirmationModal>
            )}
            
            {snackbar && <Snackbar message={snackbar} onClose={() => setSnackbar(null)} />}
        </div>
    );
};

export default ArchivedMedicinesPage;
