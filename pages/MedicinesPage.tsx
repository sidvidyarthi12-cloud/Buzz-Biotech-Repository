
import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Tabs from '../components/Tabs';
import Input from '../components/Input';
import { useAuth } from '../hooks/useAuth';
import MedicineForm from '../components/MedicineForm';
import { Medicine } from '../types';
import { addMedicine, updateMedicine, onSnapshot } from '../services/firebase';
import Spinner from '../components/Spinner';
import MedicineListItem from '../components/MedicineListItem';
import Snackbar from '../components/Snackbar';
import UpgradeModal from '../components/UpgradeModal';
import Button from '../components/Button';
import { cleanMedicineName } from '../utils';
import { triggerHaptic } from '../services/haptics';
import { logEvent } from '../services/monitoring';
import AuthModal from '../components/AuthModal';
import { RefreshIcon } from '../components/Icons';

type MedPageTab = 'add' | 'edit';
type SortOption = 'name' | 'due';

const getNextDueDate = (med: Medicine): Date | null => {
    const now = new Date();
    const sortedTimes = [...med.times].sort();
    
    for (let i = 0; i < 7; i++) {
        const checkDate = new Date(now);
        checkDate.setDate(now.getDate() + i);
        
        let isScheduledToday = false;
        switch (med.scheduleType) {
            case 'daily': isScheduledToday = true; break;
            case 'weekly': isScheduledToday = med.weekdays?.includes(checkDate.getDay()) ?? false; break;
            case 'monthly': isScheduledToday = med.monthdays?.includes(checkDate.getDate()) ?? false; break;
        }

        if (isScheduledToday) {
            for (const time of sortedTimes) {
                const [h, m] = time.split(':');
                const doseDate = new Date(checkDate);
                doseDate.setHours(parseInt(h), parseInt(m), 0, 0);
                if (doseDate >= now) {
                    return doseDate;
                }
            }
        }
    }
    return null;
};

const MedicinesPage: React.FC = () => {
  const { user, userData, isAnonymous } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<MedPageTab>('edit');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [snackbar, setSnackbar] = useState<{ message: string, onUndo?: () => void } | null>(null);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('name');
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const isInitialLoad = React.useRef(true);

  useEffect(() => {
    if (!user?.uid || !userData) {
      setLoading(false);
      return;
    }
    
    setLoading(true);

    const unsubscribe = onSnapshot(
      user.uid, 
      (updatedMeds) => {
        if (!isInitialLoad.current) {
            setConflictBanner("This list was updated elsewhere. Refreshing...");
            setTimeout(() => setConflictBanner(null), 3000);
        }
        
        const activeMeds = updatedMeds.filter(m => !m.archive);
        setMedicines(activeMeds);
        setLoading(false);
        
        if (location.state?.medId && isInitialLoad.current) {
            const medToEdit = activeMeds.find(m => m.id === location.state.medId);
            if (medToEdit) {
                setEditingMedicine(medToEdit);
                setActiveTab('add');
                navigate(location.pathname, { replace: true, state: {} });
            }
        }
        isInitialLoad.current = false;
      },
      (error) => {
        console.error('Failed to load medicines:', error);
        setMedicines([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user?.uid, userData, location.state, navigate]);

  const handleEdit = (med: Medicine) => {
    setEditingMedicine(med);
    setActiveTab('add');
    window.scrollTo(0, 0);
  };
  
  const handleCancel = () => {
    setEditingMedicine(null);
    setActiveTab('edit');
  };

  const handleSubmit = async (data: Omit<Medicine, 'id' | 'createdTime' | 'uid'>) => {
    if (!user) return;

    if (isAnonymous && medicines.length >= 5 && !editingMedicine) {
      setIsUpgradeModalOpen(true);
      return;
    }

    triggerHaptic();
    try {
      if (editingMedicine) {
        logEvent('medicine_edit_save', { medId: editingMedicine.id.substring(0,5) });
        await updateMedicine(user.uid, editingMedicine.id, data);
        setSnackbar({ message: 'Medicine updated successfully' });
      } else {
        logEvent('medicine_add_new');
        await addMedicine(user.uid, { ...data, uid: user.uid });
        setSnackbar({ message: 'Medicine added successfully' });
      }
      handleCancel();
    } catch (error) {
      console.error("Failed to save medicine:", error);
      setSnackbar({ message: 'Failed to save medicine. Please try again.' });
    }
  };

  const handleArchive = (med: Medicine) => {
    if (!user) return;
    const medId = med.id;

    // Optimistically remove from UI
    setMedicines(prevMeds => prevMeds.filter(m => m.id !== medId));

    // Define the undo action
    const handleUndo = async () => {
      // Optimistically add it back to the UI
      setMedicines(prevMeds => [...prevMeds, med].sort((a, b) => a.name.localeCompare(b.name)));
      // Send the un-archive command to the database
      try {
        await updateMedicine(user.uid, medId, { archive: false });
        logEvent('medicine_archive_undo', { medId: medId.substring(0, 5) });
      } catch (error) {
        console.error("Failed to undo archive:", error);
        // If undo fails, revert the optimistic UI change
        setMedicines(prevMeds => prevMeds.filter(m => m.id !== medId));
        setSnackbar({ message: "Failed to undo. Please check your connection." });
      }
    };

    // Show the snackbar with the undo handler
    setSnackbar({ message: `"${cleanMedicineName(med.name)}" archived.`, onUndo: handleUndo });

    // Immediately send the archive command to the database
    updateMedicine(user.uid, medId, { archive: true })
      .then(() => {
        logEvent('medicine_archive_confirmed', { medId: medId.substring(0, 5) });
      })
      .catch((error) => {
        console.error("Failed to archive medicine:", error);
        // If the archive command fails, revert the UI and show an error
        setMedicines(prevMeds => [...prevMeds, med].sort((a, b) => a.name.localeCompare(b.name)));
        setSnackbar({ message: "Failed to archive. Please try again." });
      });
  };
  
  const filteredAndSortedMeds = useMemo(() => {
    const query = searchQuery.toLowerCase();
    const filtered = medicines.filter(med => cleanMedicineName(med.name).toLowerCase().includes(query));

    if (sortOption === 'name') {
      return filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else { // 'due'
      return filtered.sort((a, b) => {
        const aDue = getNextDueDate(a);
        const bDue = getNextDueDate(b);
        if (aDue && bDue) return aDue.getTime() - bDue.getTime();
        if (aDue) return -1;
        if (bDue) return 1;
        return a.name.localeCompare(b.name);
      });
    }
  }, [medicines, searchQuery, sortOption]);

  const tabs = [
    { id: 'edit' as MedPageTab, label: 'My Medicines' },
    { id: 'add' as MedPageTab, label: editingMedicine ? 'Edit Medicine' : '+ Add New' },
  ];

  if (loading) {
    return <div className="flex justify-center items-center h-64"><Spinner /></div>;
  }
  
  return (
    <div className="p-4">
      {conflictBanner && (
          <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-4 mb-4" role="alert">
              <p>{conflictBanner}</p>
          </div>
      )}
    
    <div className="flex items-center justify-between mb-4">
      <div className="flex-1">
        <Tabs tabs={tabs} activeTab={activeTab} onTabClick={(tab) => {
          if (tab === 'add') {
            setEditingMedicine(null);
          }
          setActiveTab(tab);
        }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '1rem' }}>
        {isAnonymous && (
          <button
            onClick={() => setShowAuthModal(true)}
            style={{
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              backgroundColor: '#2F3A4A',
              color: 'white',
              fontWeight: 600,
              fontSize: '0.9375rem',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            Save
          </button>
        )}
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '0.625rem',
            borderRadius: '0.5rem',
            backgroundColor: '#2F3A4A',
            color: 'white',
            fontWeight: 600,
            fontSize: '0.9375rem',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '2.5rem',
            height: '2.5rem'
          }}
          title="Refresh"
        >
          <RefreshIcon style={{ width: '1.25rem', height: '1.25rem' }} />
        </button>
      </div>
    </div>

      <div className="mt-6">
        {activeTab === 'edit' ? (
          <div>
            <div className="mb-4">
              <div className="flex bg-surface-1 dark:bg-gray-800 rounded-lg border border-border-hairline dark:border-gray-700">
                <input 
                  type="text"
                  placeholder="Search medicines..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-grow px-4 py-2.5 bg-transparent border-none outline-none text-sm text-text-primary dark:text-gray-300 placeholder:text-text-muted"
                />
                <div className="flex items-center px-4">
                  <div className="h-6 w-px bg-border-hairline dark:bg-gray-700"></div>
                </div>
                <select 
                  value={sortOption} 
                  onChange={(e) => setSortOption(e.target.value as SortOption)}
                  className="px-4 py-2.5 bg-transparent border-none outline-none text-sm text-text-primary dark:text-gray-300 cursor-pointer focus:ring-0"
                >
                  <option value="name">Sort by Name</option>
                  <option value="due">Sort by Next Dose</option>
                </select>
              </div>
            </div>
            {filteredAndSortedMeds.length > 0 ? (
              <>
                <div className="space-y-3">
                  {filteredAndSortedMeds.map(med => (
                    <MedicineListItem 
                      key={med.id} 
                      medicine={med} 
                      onEdit={handleEdit} 
                      onArchive={handleArchive}
                    />
                  ))}
                </div>
                <div className="mt-8" style={{ padding: '0 24px 12px 24px' }}>
                  <button 
                    onClick={() => setActiveTab('add')}
                    className="w-full mx-auto block shadow-xl hover:opacity-90 active:scale-95 transition-all"
                    style={{ 
                      backgroundColor: '#2F3A4A',
                      color: '#ffffff',
                      padding: '12px 36px',
                      fontSize: '14px',
                      fontWeight: '600',
                      borderRadius: '50px',
                      border: 'none',
                      cursor: 'pointer',
                      maxWidth: '320px'
                    }}
                  >
                    Add More
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-16 px-8 bg-surface-1 dark:bg-gray-800 border border-border-hairline dark:border-gray-700 rounded-2xl shadow-md">
                <h3 className="text-2xl font-bold text-text-primary dark:text-gray-200">No Medicines Yet</h3>
                <p className="text-text-muted mt-3 mb-8">Click the '+ Add New' tab to get started.</p>
                <div style={{ padding: '0 24px 12px 24px' }}>
                  <button 
                    onClick={() => setActiveTab('add')}
                    className="w-full mx-auto block shadow-xl hover:opacity-90 active:scale-95 transition-all"
                    style={{ 
                      backgroundColor: '#2F3A4A',
                      color: '#ffffff',
                      padding: '12px 36px',
                      fontSize: '14px',
                      fontWeight: '600',
                      borderRadius: '50px',
                      border: 'none',
                      cursor: 'pointer',
                      maxWidth: '320px'
                    }}
                  >
                    Add First Medicine
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <MedicineForm 
            initialData={editingMedicine} 
            onSubmit={handleSubmit} 
            onCancel={handleCancel}
          />
        )}
      </div>

      {snackbar && (
        <Snackbar
          message={snackbar.message}
          onUndo={snackbar.onUndo}
          onClose={() => setSnackbar(null)}
          duration={3000}
        />
      )}
      <UpgradeModal isOpen={isUpgradeModalOpen} onClose={() => setIsUpgradeModalOpen(false)} />
      
      {showAuthModal && (
        <AuthModal 
          initialMode="signup" 
          onClose={() => setShowAuthModal(false)} 
        />
      )}
    </div>
  );
};

export default MedicinesPage;