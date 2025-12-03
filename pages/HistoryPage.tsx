
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCare } from '../hooks/useCare';
import { IntakeLog, IntakeStatus } from '../types';
import { getIntakeLogs } from '../services/firebase';
import Spinner from '../components/Spinner';
import Tabs from '../components/Tabs';
import MedicineCard from '../components/MedicineCard';
import { cleanMedicineName, formatTime } from '../utils';

type StatusFilter = 'all' | IntakeStatus;
type DateFilter = 'today' | '7d' | '30d' | 'all';

const ON_TIME_WINDOW_MINUTES = 30;

const parseTimeToMinutes = (timeStr?: string): number | null => {
    if (!timeStr) return null;
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;
    const hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    if (isNaN(hours) || isNaN(minutes)) return null;
    return hours * 60 + minutes;
};

const formatTakenTime = (takenAt?: Date | string) => {
    if (!takenAt) return 'Not recorded';
    const date = new Date(takenAt);
    if (isNaN(date.getTime())) return 'Not recorded';
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
};

const getTimingMeta = (log: IntakeLog) => {
    const scheduledDisplay = log.doseTime ? formatTime(log.doseTime) : 'Not set';
    const scheduledMinutes = parseTimeToMinutes(log.doseTime);
    const takenDate = log.takenAt ? new Date(log.takenAt) : null;
    const takenMinutes = log.status === 'taken' && takenDate ? (takenDate.getHours() * 60 + takenDate.getMinutes()) : null;
    const palette = {
        success: {
            badge: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
            text: 'text-green-700 dark:text-green-300'
        },
        danger: {
            badge: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
            text: 'text-red-700 dark:text-red-300'
        }
    };

    if (log.status !== 'taken' || takenMinutes === null || scheduledMinutes === null) {
        const label = log.status === 'skipped' ? 'Skipped' : 'Missed';
        return {
            scheduledDisplay,
            takenDisplay: log.status === 'taken' ? formatTakenTime(log.takenAt) : (log.status === 'skipped' ? 'Skipped' : 'Not recorded'),
            badgeLabel: label,
            badgeClass: palette.danger.badge,
            takenTextClass: palette.danger.text
        };
    }

    const diff = Math.abs(takenMinutes - scheduledMinutes);
    const minutesDifference = Math.min(diff, (24 * 60) - diff);
    const onTime = minutesDifference <= ON_TIME_WINDOW_MINUTES;
    const colors = onTime ? palette.success : palette.danger;

    return {
        scheduledDisplay,
        takenDisplay: formatTakenTime(log.takenAt),
        badgeLabel: onTime ? 'On Time' : 'Late',
        badgeClass: colors.badge,
        takenTextClass: colors.text
    };
};

const HistoryPage: React.FC = () => {
    const { user, userData } = useAuth();
    const { isViewingAsCaregiver, viewedPatient } = useCare();
    const [logs, setLogs] = useState<IntakeLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [dateFilter, setDateFilter] = useState<DateFilter>('today');

    const activeUid = isViewingAsCaregiver ? viewedPatient?.uid : user?.uid;

    const fetchLogs = useCallback(async () => {
        if(activeUid && (userData || viewedPatient)) {
            // Only fetch if we have userData (ensures auth is fully ready)
            setLoading(true);
            try {
                const intakeLogs = await getIntakeLogs(activeUid);
                setLogs(intakeLogs);
            } catch (error) {
                console.error("Failed to fetch intake logs:", error);
                setLogs([]);
            } finally {
                setLoading(false);
            }
        } else {
            setLogs([]);
            setLoading(false);
        }
    }, [activeUid, userData, viewedPatient]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const filteredLogs = useMemo(() => {
        let filtered = logs;
        if (statusFilter !== 'all') {
            filtered = filtered.filter(log => log.status === statusFilter);
        }

        if (dateFilter !== 'all') {
            const now = new Date();
            let startDate = new Date();
            if (dateFilter === 'today') {
                startDate.setHours(0,0,0,0);
            } else if (dateFilter === '7d') {
                startDate.setDate(now.getDate() - 7);
                startDate.setHours(0,0,0,0);
            } else if (dateFilter === '30d') {
                startDate.setDate(now.getDate() - 30);
                startDate.setHours(0,0,0,0);
            }
            
            filtered = filtered.filter(log => new Date(log.takenAt) >= startDate);
        }

        return filtered;
    }, [logs, statusFilter, dateFilter]);

    const groupedLogs = useMemo(() => {
        return filteredLogs.reduce((acc, log) => {
            const date = new Date(log.takenAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            if (!acc[date]) {
                acc[date] = [];
            }
            acc[date].push(log);
            return acc;
        }, {} as Record<string, IntakeLog[]>);
    }, [filteredLogs]);

    const sortedDates = Object.keys(groupedLogs).sort((a,b) => new Date(b).getTime() - new Date(a).getTime());

    return (
        <div className="p-4">
            <NavLink to="/profile" className="text-accent-blue hover:underline mb-4 inline-block">&larr; Back to Profile</NavLink>
            <h1 className="text-3xl font-bold mb-4">{isViewingAsCaregiver ? `${viewedPatient?.name}'s` : 'My'} Intake History</h1>

            <div className="space-y-4 mb-6">
                <Tabs 
                    tabs={[
                        {id: 'all', label: 'All'}, 
                        {id: 'taken', label: 'Taken'}, 
                        {id: 'skipped', label: 'Skipped'}, 
                        {id: 'missed', label: 'Missed'}
                    ]}
                    activeTab={statusFilter}
                    onTabClick={(tab) => setStatusFilter(tab as StatusFilter)}
                />
                <Tabs 
                    tabs={[
                        {id: 'today', label: 'Today'},
                        {id: '7d', label: 'Last 7 Days'},
                        {id: '30d', label: 'Last 30 Days'},
                        {id: 'all', label: 'All Time'},
                    ]}
                    activeTab={dateFilter}
                    onTabClick={(tab) => setDateFilter(tab as DateFilter)}
                />
            </div>

            {loading ? <div className="flex justify-center mt-8"><Spinner/></div> :
            logs.length === 0 ? (
                <div className="text-center text-text-muted mt-8 p-6 bg-surface-1 dark:bg-gray-800 rounded-lg">
                    <p className="font-semibold">History is Empty</p>
                    <p className="mt-2 text-sm">When a dose is marked as taken, skipped, or missed from the Home screen, it will be logged here.</p>
                </div>
            ) : filteredLogs.length === 0 ? (
                <div className="text-center text-text-muted mt-8 p-6">
                    <p>No history found for the selected filters.</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {sortedDates.map(date => (
                        <div key={date}>
                            <h2 className="text-lg font-semibold mb-2 text-text-primary dark:text-gray-300">{date}</h2>
                            <div className="space-y-2">
                                {groupedLogs[date].map(log => {
                                    const timing = getTimingMeta(log);
                                    return (
                                        <MedicineCard
                                            key={log.id}
                                            actions={
                                                <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap ${timing.badgeClass}`}>
                                                    {timing.badgeLabel}
                                                </span>
                                            }
                                            footer={
                                                <div className="text-xs space-y-1">
                                                    <p className="text-text-muted">Scheduled: {timing.scheduledDisplay}</p>
                                                    <p className={`font-medium ${timing.takenTextClass}`}>
                                                        Taken: {timing.takenDisplay}
                                                    </p>
                                                </div>
                                            }
                                        >
                                            <div>
                                                <p className="font-semibold">{cleanMedicineName(log.medName || '')}</p>
                                                <p className="text-sm text-text-muted">{log.dosage}</p>
                                            </div>
                                        </MedicineCard>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default HistoryPage;
