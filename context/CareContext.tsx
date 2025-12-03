import React, { createContext, useState, useEffect, ReactNode, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Relationship, CareContextType, PatientData, CaregiverData } from '../types';
import { 
    fromFirestore,
    createCaregiverInvite,
    redeemCaregiverInvite,
    updateRelationshipStatus,
} from '../services/firebase';
// FIX: `db` is not exported from '../services/firebase'. Import it directly from config.
import { db } from '../firebaseConfig';
import { logEvent, logError } from '../services/monitoring';

const defaultState: CareContextType = {
    isViewingAsCaregiver: false,
    viewedPatient: null,
    myPatients: [],
    myPendingPatients: [],
    myCaregivers: [],
    pendingCaregiverRequests: [],
    startViewingPatient: async () => {},
    stopViewingPatient: () => {},
    generateInvite: async () => null,
    cancelInvite: async () => {},
    submitInviteCode: async () => ({ success: false, error: 'Not implemented' }),
    approveRequest: async () => {},
    declineOrRevoke: async () => {},
    loading: true,
};

export const CareContext = createContext<CareContextType>(defaultState);

export const CareProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const { user, userData } = useAuth();
    // Use internal state for the caregiver view choice. The context will provide a derived, validated state.
    const [internal_isViewingAsCaregiver, setInternal_isViewingAsCaregiver] = useState(false);
    const [internal_viewedPatient, setInternal_viewedPatient] = useState<{uid: string, name: string} | null>(null);

    const [patientRels, setPatientRels] = useState<Relationship[]>([]);
    const [caregiverRels, setCaregiverRels] = useState<Relationship[]>([]);
    const [patientRelsLoading, setPatientRelsLoading] = useState(true);
    const [caregiverRelsLoading, setCaregiverRelsLoading] = useState(true);

    useEffect(() => {
        if (!user?.uid || !userData) {
            setPatientRels([]);
            setCaregiverRels([]);
            setPatientRelsLoading(false);
            setCaregiverRelsLoading(false);
            return;
        }

        setPatientRelsLoading(true);
        const patientQuery = db.collection('relationships').where('patient_uid', '==', user.uid);
        const unsubPatient = patientQuery.onSnapshot((snapshot) => {
            setPatientRels(snapshot.docs.map(doc => fromFirestore<Relationship>(doc)));
            setPatientRelsLoading(false);
        }, (error) => {
            logError(error, { context: 'patientRelsListener' });
            setPatientRels([]);
            setPatientRelsLoading(false);
        });

        setCaregiverRelsLoading(true);
        const caregiverQuery = db.collection('relationships').where('caregiver_uid', '==', user.uid);
        const unsubCaregiver = caregiverQuery.onSnapshot((snapshot) => {
            setCaregiverRels(snapshot.docs.map(doc => fromFirestore<Relationship>(doc)));
            setCaregiverRelsLoading(false);
        }, (error) => {
            logError(error, { context: 'caregiverRelsListener' });
            setCaregiverRels([]);
            setCaregiverRelsLoading(false);
        });
        
        return () => {
            unsubPatient();
            unsubCaregiver();
        };
    }, [user?.uid, userData]);

    const loading = patientRelsLoading || caregiverRelsLoading;

    const relationships = useMemo(() => {
        const allRelsMap = new Map<string, Relationship>();
        [...patientRels, ...caregiverRels].forEach(rel => {
            allRelsMap.set(rel.id, rel);
        });
        return Array.from(allRelsMap.values());
    }, [patientRels, caregiverRels]);

    const myPatients: PatientData[] = relationships
        .filter(r => r.caregiver_uid === user?.uid && r.status === 'active')
        .map(r => ({ uid: r.patient_uid, name: r.patient_name, status: r.status, relationship_id: r.id }));

    const myPendingPatients: PatientData[] = relationships
        .filter(r => r.caregiver_uid === user?.uid && r.status === 'pending')
        .map(r => ({ uid: r.patient_uid, name: r.patient_name, status: r.status, relationship_id: r.id }));

    const myCaregivers: CaregiverData[] = relationships
        .filter(r => r.patient_uid === user?.uid && r.status === 'active' && r.caregiver_uid)
        .map(r => ({ 
            uid: r.caregiver_uid!, 
            name: r.caregiver_name!, 
            email: r.caregiver_email,
            status: r.status, 
            relationship_id: r.id 
        }));
    
    const pendingCaregiverRequests = relationships
        .filter(r => r.patient_uid === user?.uid && r.status === 'pending' && r.caregiver_uid);

    // CORE FIX: Derive the public-facing caregiver state. This validates the internal
    // selection against the current user's actual permissions on every render,
    // synchronously clearing the state on user change and fixing the race condition.
    const isViewedPatientValid = useMemo(() => {
        if (!internal_isViewingAsCaregiver || !internal_viewedPatient || !user) {
            return false;
        }
        return myPatients.some(p => p.uid === internal_viewedPatient.uid);
    }, [internal_isViewingAsCaregiver, internal_viewedPatient, myPatients, user]);

    const isViewingAsCaregiver = isViewedPatientValid;
    const viewedPatient = isViewedPatientValid ? internal_viewedPatient : null;

    const startViewingPatient = async (patient: PatientData) => {
        logEvent('caregiver_start_viewing', { patientId: patient.uid.substring(0, 5) });
        setInternal_viewedPatient({ uid: patient.uid, name: patient.name });
        setInternal_isViewingAsCaregiver(true);
    };

    const stopViewingPatient = () => {
        logEvent('caregiver_stop_viewing');
        setInternal_viewedPatient(null);
        setInternal_isViewingAsCaregiver(false);
    };

    const generateInvite = async () => {
        if (!user) return null;
        logEvent('caregiver_invite_generate');
        return await createCaregiverInvite();
    };

    const cancelInvite = async (relationshipId: string) => {
        logEvent('caregiver_invite_cancel', { relId: relationshipId.substring(0, 5) });
        await updateRelationshipStatus(relationshipId, 'revoked');
    };

    const submitInviteCode = async (code: string): Promise<{ success: boolean; error?: string; }> => {
        if (!user) return { success: false, error: 'You must be logged in.' };
        
        logEvent('caregiver_submit_code');
        
        try {
            const result = await redeemCaregiverInvite(code);
            if (result.success) {
                return { success: true };
            } else {
                let errorMessage: string;
                switch(result.error) {
                    case 'INVALID_CODE': errorMessage = 'That code isn’t valid.'; break;
                    case 'EXPIRED': errorMessage = 'This code expired. Ask for a new one.'; break;
                    case 'ALREADY_USED': errorMessage = 'That code was already used.'; break;
                    case 'SELF_NOT_ALLOWED': errorMessage = 'You can’t use your own invite.'; break;
                    default:
                        errorMessage = 'An unknown error occurred.';
                        logError(new Error('Unknown redeem error'), { code: result.error });
                }
                return { success: false, error: errorMessage };
            }
        } catch (error: any) {
            logError(error, { context: 'submitInviteCode' });
            return { success: false, error: error.message || 'An error occurred connecting to the server.' };
        }
    };
    
    const approveRequest = async (relationshipId: string) => {
        logEvent('caregiver_request_approve', { relId: relationshipId.substring(0, 5) });
        await updateRelationshipStatus(relationshipId, 'active');
    };

    const declineOrRevoke = async (relationshipId: string) => {
        logEvent('caregiver_revoke', { relId: relationshipId.substring(0, 5) });
        await updateRelationshipStatus(relationshipId, 'revoked');
    };

    const value = {
        isViewingAsCaregiver,
        viewedPatient,
        myPatients,
        myPendingPatients,
        myCaregivers,
        pendingCaregiverRequests,
        startViewingPatient,
        stopViewingPatient,
        generateInvite,
        cancelInvite,
        submitInviteCode,
        approveRequest,
        declineOrRevoke,
        loading,
    };

    return <CareContext.Provider value={value}>{children}</CareContext.Provider>;
};