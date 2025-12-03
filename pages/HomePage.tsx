import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCare } from '../hooks/useCare';
import { Medicine, Dose, IntakeStatus, IntakeLog } from '../types';
import { getMedicines, logIntake, deleteIntakeLog, getIntakeLogs, updateUserDoc } from '../services/firebase';
import { updateAuthProfile } from '../auth';
import { db } from '../firebaseConfig';
import Spinner from '../components/Spinner';
import Tabs from '../components/Tabs';
import DoseCard from '../components/DoseCard';
import Snackbar from '../components/Snackbar';
import DoseDetailsModal from '../components/DoseDetailsModal';
import Button from '../components/Button';
import { useNavigate } from 'react-router-dom';
import { cleanMedicineName, formatTime } from '../utils';
import { triggerHaptic } from '../services/haptics';
import { logEvent } from '../services/monitoring';
import Modal from '../components/Modal';
import Input from '../components/Input';
import AuthModal from '../components/AuthModal';
import { RefreshIcon } from '../components/Icons';

const getTodayDoses = (medicines: Medicine[], intakeLogs: IntakeLog[], pendingLogs: IntakeLog[], snoozedDoses: Map<string, Date>): Dose[] => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 for Sunday
    const dayOfMonth = today.getDate();
    
    const todayLogs = [...intakeLogs, ...pendingLogs].filter(log => {
        const logDate = new Date(log.takenAt);
        return logDate.getDate() === today.getDate() &&
               logDate.getMonth() === today.getMonth() &&
               logDate.getFullYear() === today.getFullYear();
    });

    const doses: Dose[] = [];
    
    medicines.forEach(med => {
        const startDate = new Date(med.startDate);
        startDate.setHours(0,0,0,0);
        const endDate = med.endDate ? new Date(med.endDate) : null;
        if(endDate) endDate.setHours(23,59,59,999);
        
        if (today < startDate || (endDate && today > endDate)) {
            return;
        }

        let isScheduledToday = false;
        switch (med.scheduleType) {
            case 'daily':
                isScheduledToday = true;
                break;
            case 'weekly':
                isScheduledToday = med.weekdays?.includes(dayOfWeek) ?? false;
                break;
            case 'monthly':
                isScheduledToday = med.monthdays?.includes(dayOfMonth) ?? false;
                break;
        }

        if (isScheduledToday) {
            med.times.forEach(time => {
                const logForThisTime = todayLogs.find(l => l.medId === med.id && l.doseTime === time);
                const snoozedUntil = snoozedDoses.get(`${med.id}-${time}`);

                doses.push({
                    medId: med.id,
                    name: med.name,
                    dosage: med.dosage,
                    form: med.form,
                    instructions: med.instructions,
                    colorHex: med.colorHex,
                    time,
                    status: logForThisTime?.status,
                    logId: logForThisTime?.id,
                    snoozedUntil: snoozedUntil,
                });
            });
        }
    });

    return doses.sort((a, b) => a.time.localeCompare(b.time));
};


const HomePage: React.FC = () => {
  const { user, userData, refreshUserData, isAnonymous } = useAuth();
  const { isViewingAsCaregiver, viewedPatient } = useCare();
  const navigate = useNavigate();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [intakeLogs, setIntakeLogs] = useState<IntakeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [snackbar, setSnackbar] = useState<{ message: string; onUndo?: () => void } | null>(null);
  const [pendingActions, setPendingActions] = useState<Map<string, { log: IntakeLog, timerId: ReturnType<typeof setTimeout> }>>(new Map());
  const [detailsModalDose, setDetailsModalDose] = useState<Dose | null>(null);
  const [snoozedDoses, setSnoozedDoses] = useState<Map<string, Date>>(new Map());
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showStreakModal, setShowStreakModal] = useState(false);

  const [isNameModalOpen, setIsNameModalOpen] = useState(false);
  const [nameForPrompt, setNameForPrompt] = useState('');
  const [isNameSubmitting, setIsNameSubmitting] = useState(false);
  
  const activeUser = isViewingAsCaregiver ? viewedPatient : user;
  
  const fetchMedsAndLogs = useCallback(async () => {
    if (activeUser?.uid && userData) {
      // Only fetch if we have both user and userData (ensures auth is fully ready)
      setLoading(true);
      try {
        const [meds, logs] = await Promise.all([
          getMedicines(activeUser.uid),
          getIntakeLogs(activeUser.uid),
        ]);
        setMedicines(meds);
        setIntakeLogs(logs);
      } catch (error) {
        console.error("Failed to fetch medicines and logs:", error);
        // Don't crash the app, just log the error
        setMedicines([]);
        setIntakeLogs([]);
      } finally {
        setLoading(false);
      }
    } else {
      // No user yet, set empty state
      setMedicines([]);
      setIntakeLogs([]);
      setLoading(false);
    }
  }, [activeUser?.uid, userData]);

  useEffect(() => {
    fetchMedsAndLogs();
  }, [fetchMedsAndLogs]);
  
  useEffect(() => {
    if (userData && !userData.displayName && !userData.isAnonymous && !userData.promptedForName && !isViewingAsCaregiver) {
        setIsNameModalOpen(true);
    }
  }, [userData, isViewingAsCaregiver]);

  const handleNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user && nameForPrompt.trim()) {
        setIsNameSubmitting(true);
        try {
            await updateAuthProfile(nameForPrompt.trim());
            await updateUserDoc(user.uid, { displayName: nameForPrompt.trim(), promptedForName: true });
            await refreshUserData();
            setIsNameModalOpen(false);
        } catch (error) {
            console.error("Failed to update name:", error);
            const message = error instanceof Error ? error.message : "An unknown error occurred.";
            setSnackbar({ message: `Failed to update name: ${message}` });
        } finally {
            setIsNameSubmitting(false);
        }
    }
  };
  
  const pendingLogs = useMemo(() => Array.from(pendingActions.values()).map((p: {log: IntakeLog}) => p.log), [pendingActions]);
  const todayDoses = useMemo(() => getTodayDoses(medicines, intakeLogs, pendingLogs, snoozedDoses), [medicines, intakeLogs, pendingLogs, snoozedDoses]);
  
  // Calculate progress
  const totalDosesCount = todayDoses.length;
  const takenDosesCount = todayDoses.filter(d => d.status === 'taken' || d.status === 'skipped').length;
  
  // Check for streak update
  useEffect(() => {
    const checkStreak = async () => {
      if (!user || !userData || totalDosesCount === 0 || isViewingAsCaregiver) return;

      const isComplete = takenDosesCount === totalDosesCount;
      
      if (isComplete) {
        const today = new Date().toISOString().split('T')[0];
        const lastStreakDate = userData.lastStreakDate;
        
        // Only update if we haven't updated today
        if (lastStreakDate !== today) {
          let newStreak = (userData.currentStreak || 0);
          
          // Check if streak is continuous (last update was yesterday)
          if (lastStreakDate) {
            const lastDate = new Date(lastStreakDate);
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];
            
            if (lastStreakDate === yesterdayStr) {
              newStreak += 1;
            } else {
              // Streak broken, reset to 1
              newStreak = 1;
            }
          } else {
            // First time streak
            newStreak = 1;
          }

          try {
            await updateUserDoc(user.uid, {
              currentStreak: newStreak,
              lastStreakDate: today
            });
            await refreshUserData();
            setShowStreakModal(true);
            triggerHaptic();
          } catch (error) {
            console.error("Failed to update streak:", error);
          }
        }
      }
    };

    checkStreak();
  }, [takenDosesCount, totalDosesCount, user, userData, isViewingAsCaregiver]);

  const timeTabs = useMemo(() => {
    const uniqueTimes = [...new Set<string>(todayDoses.filter(d => !d.status).map(d => d.time))];
    return uniqueTimes.map(time => ({ id: time, label: formatTime(time) }));
  }, [todayDoses]);

  const [activeTab, setActiveTab] = useState<string | null>(null);

  useEffect(() => {
    if (timeTabs.length > 0 && !activeTab) {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const nextTab = timeTabs.find(tab => tab.id >= currentTime);
      setActiveTab(nextTab ? nextTab.id : timeTabs[0].id);
    } else if (timeTabs.length === 0) {
        setActiveTab(null);
    }
  }, [timeTabs, activeTab]);

  const handleDoseAction = async (medId: string, time: string, status: IntakeStatus) => {
    const doseKey = `${medId}-${time}`;
    if (!user || pendingActions.has(doseKey) || isViewingAsCaregiver) return;
    
    triggerHaptic();
    logEvent(`dose_action`, { status, medId: medId.substring(0, 5) });
    
    const med = medicines.find(m => m.id === medId);
    if (!med) return;

    const logData = { uid: user.uid, medId, medName: med.name, dosage: med.dosage, status, doseTime: time };
    const newLog = await logIntake(user.uid, logData);
    
    const timerId = setTimeout(() => {
        setIntakeLogs(prev => [...prev, newLog]);
        setPendingActions(prev => {
            const newMap = new Map(prev);
            newMap.delete(doseKey);
            return newMap;
        });
    }, 3000);

    setPendingActions(prev => new Map(prev).set(doseKey, { log: newLog, timerId }));

    const undo = async () => {
      clearTimeout(timerId);
      await deleteIntakeLog(user.uid, newLog.id);
      setPendingActions(prev => {
          const newMap = new Map(prev);
          newMap.delete(doseKey);
          return newMap;
      });
    };

    setSnackbar({ message: `Marked as ${status}`, onUndo: undo });
  };
  
  const handleSnooze = async (medId: string, time: string) => {
      if (isViewingAsCaregiver) return;
    const doseKey = `${medId}-${time}`;
    const snoozedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now
    
    triggerHaptic();
    logEvent('dose_snooze', { medId: medId.substring(0, 5) });

    const currentSnoozes = new Map(snoozedDoses);
    currentSnoozes.set(doseKey, snoozedUntil);
    setSnoozedDoses(currentSnoozes);

    // Save snooze to Firestore for notification
    try {
      const medicine = medicines.find(m => m.id === medId);
      if (medicine && user) {
        await db.collection('users').doc(user.uid).collection('snoozes').doc(doseKey).set({
          medicineId: medId,
          medicineName: medicine.name,
          scheduledTime: time,
          snoozedUntil: snoozedUntil,
          createdAt: new Date(),
        });
      }
    } catch (error) {
      console.error('Error saving snooze:', error);
    }

    const undo = async () => {
        const newMap = new Map(snoozedDoses);
        newMap.delete(doseKey);
        setSnoozedDoses(newMap);
        logEvent('dose_snooze_undo', { medId: medId.substring(0, 5) });
        
        // Delete snooze from Firestore
        try {
          if (user) {
            await db.collection('users').doc(user.uid).collection('snoozes').doc(doseKey).delete();
          }
        } catch (error) {
          console.error('Error deleting snooze:', error);
        }
    };
    setSnackbar({ message: 'Snoozed for 10 minutes', onUndo: undo });
  };

  const filteredDoses = useMemo(() => {
    return todayDoses.filter(dose => dose.time === activeTab && !dose.status);
  }, [todayDoses, activeTab]);
  
  const handleEditMedicine = (medId: string) => {
    setDetailsModalDose(null);
    navigate('/medicines', { state: { medId: medId } });
  }

  const refillAlerts = useMemo(() => {
    return medicines.filter(med => {
        if (!med.quantity_on_hand || !med.daily_dose) return false;
        const daysRemaining = Math.floor(med.quantity_on_hand / Math.max(med.daily_dose, 0.001));
        return daysRemaining <= 3;
    });
  }, [medicines]);

  const fullMedicineForDetails = detailsModalDose ? medicines.find(m => m.id === detailsModalDose.medId) : null;
  const greetingName = (isViewingAsCaregiver ? viewedPatient?.name : userData?.displayName)?.split(' ')[0] || 'there';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border-hairline">
        <div className="px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-primary dark:text-white">
              {getGreeting()}, {userData?.displayName?.split(' ')[0] || 'Buzz'}
            </h1>
            <p className="text-text-muted text-sm">Here's your schedule for today.</p>
          </div>
          <button 
            onClick={fetchMedsAndLogs} 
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
        
        {/* Progress Bar */}
        
        {/* Time Tabs */}
        {timeTabs.length > 0 && (
          <div className="px-4 pb-2 overflow-x-auto scrollbar-hide flex gap-2">
            {timeTabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.id 
                    ? 'bg-primary text-white shadow-md' 
                    : 'bg-surface-1 text-text-muted hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64"><Spinner /></div>
      ) : (
        <>
          {todayDoses.length > 0 && todayDoses.some(dose => !dose.status) ? (
            <div>
              <Tabs tabs={timeTabs} activeTab={activeTab || ''} onTabClick={(tabId) => setActiveTab(tabId)} className="sticky top-0 bg-background/80 backdrop-blur-sm z-10" />
              <div className="mt-6">
                {filteredDoses.length > 0 ? (
                  filteredDoses.map(dose => (
                      <DoseCard 
                          key={`${dose.medId}-${dose.time}`} 
                          dose={dose} 
                          onAction={handleDoseAction}
                          onSnooze={handleSnooze}
                          onDetails={setDetailsModalDose}
                          isPending={pendingActions.has(`${dose.medId}-${dose.time}`)}
                          isReadOnly={isViewingAsCaregiver}
                      />
                  ))
                ) : (
                  <div className="text-center py-16 px-4 bg-surface-1 dark:bg-gray-800 rounded-lg">
                      <h3 className="text-lg font-semibold text-text-primary dark:text-gray-200">All Done for Today!</h3>
                      <p className="text-text-muted mt-2 mb-6">{isViewingAsCaregiver ? `${viewedPatient?.name}` : 'You'} have no scheduled medications left.</p>
                      {!isViewingAsCaregiver && (
                        <div style={{ padding: '0 24px 12px 24px' }}>
                          <button 
                            onClick={() => navigate('/medicines')}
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
                            Manage Medicines
                          </button>
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 px-4 bg-surface-1 dark:bg-gray-800 rounded-lg">
                <h3 className="text-lg font-semibold text-text-primary dark:text-gray-200">All Done for Today!</h3>
                <p className="text-text-muted mt-2 mb-6">{isViewingAsCaregiver ? `${viewedPatient?.name}` : 'You'} have no scheduled medications left.</p>
                {!isViewingAsCaregiver && (
                  <div style={{ padding: '0 24px 12px 24px' }}>
                    <button 
                      onClick={() => navigate('/medicines')}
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
                      Manage Medicines
                    </button>
                  </div>
                )}
            </div>
          )}
        </>
      )}

      {snackbar && (
        <Snackbar
          message={snackbar.message}
          onUndo={snackbar.onUndo}
          onClose={() => setSnackbar(null)}
          duration={3000}
        />
      )}

      {fullMedicineForDetails && (
          <DoseDetailsModal 
            isOpen={!!detailsModalDose}
            onClose={() => setDetailsModalDose(null)}
            medicine={fullMedicineForDetails}
            onEdit={handleEditMedicine}
          />
      )}

      <Modal isOpen={isNameModalOpen} onClose={() => {}} title="What should we call you?">
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">Please enter your name to personalize your experience.</p>
        <form onSubmit={handleNameSubmit} className="space-y-4">
            <Input 
                type="text"
                label="Full Name"
                value={nameForPrompt}
                onChange={e => setNameForPrompt(e.target.value)}
                required
                placeholder="Jane Doe"
            />
            <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isNameSubmitting || !nameForPrompt.trim()}>
                    {isNameSubmitting ? <Spinner size="sm" /> : 'Save Name'}
                </Button>
            </div>
        </form>
    </Modal>

    {showAuthModal && (
        <AuthModal 
          initialMode="signup" 
          onClose={() => setShowAuthModal(false)} 
        />
      )}
      
    </div>
  );
};

export default HomePage;