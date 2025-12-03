import { db, functions, firebase } from '../firebaseConfig';

import { UserData, Medicine, IntakeLog, Relationship, Invite } from '../types';

// --- UTILS ---

/**
 * Creates a new object with all `undefined` properties removed.
 * Firestore does not support `undefined` values.
 * @param data The object to sanitize.
 * @returns A new object without any `undefined` properties.
 */
const sanitizeForFirestore = (data: Record<string, any>): Record<string, any> => {
    const sanitizedData: Record<string, any> = {};
    for (const key in data) {
        if (data[key] !== undefined) {
            sanitizedData[key] = data[key];
        }
    }
    return sanitizedData;
};

export const fromFirestore = <T extends { id: string }>(snapshot: firebase.firestore.DocumentSnapshot): T => {
    const data = snapshot.data() as any;
    // Convert all Timestamp fields to Date
    for (const key in data) {
        if (data[key] instanceof firebase.firestore.Timestamp) {
            data[key] = data[key].toDate();
        }
    }
    return { ...data, id: snapshot.id } as T;
};

// --- FIRESTORE ---

export const onSnapshot = (
    uid: string, 
    callback: (meds: Medicine[]) => void,
    onError?: (error: Error) => void
): (() => void) => {
    const q = db.collection('users').doc(uid).collection('medicines');
    return q.onSnapshot(
        (querySnapshot) => {
            const meds = querySnapshot.docs.map(doc => fromFirestore<Medicine>(doc));
            callback(meds);
        },
        (error) => {
            console.error('Medicine snapshot error:', error);
            if (onError) {
                onError(error);
            }
        }
    );
};

export const onSnapshotRelationships = (uid: string, callback: (rels: Relationship[]) => void): (() => void) => {
    let patientRels: Relationship[] = [];
    let caregiverRels: Relationship[] = [];

    const mergeAndCallback = () => {
        const allRelsMap = new Map<string, Relationship>();
        [...patientRels, ...caregiverRels].forEach(rel => {
            allRelsMap.set(rel.id, rel);
        });
        callback(Array.from(allRelsMap.values()));
    };

    const q1 = db.collection('relationships').where('patient_uid', '==', uid);
    const unsub1 = q1.onSnapshot((querySnapshot) => {
        patientRels = querySnapshot.docs.map(doc => fromFirestore<Relationship>(doc));
        mergeAndCallback();
    });

    const q2 = db.collection('relationships').where('caregiver_uid', '==', uid);
    const unsub2 = q2.onSnapshot((querySnapshot) => {
        caregiverRels = querySnapshot.docs.map(doc => fromFirestore<Relationship>(doc));
        mergeAndCallback();
    });

    return () => {
        unsub1();
        unsub2();
    };
};

export const getUserDoc = async (uid: string): Promise<UserData | null> => {
  const userDocRef = db.collection('users').doc(uid);
  const userDocSnap = await userDocRef.get();
  if (userDocSnap.exists) {
    const data = userDocSnap.data() as any;
    for (const key in data) {
        if (data[key] instanceof firebase.firestore.Timestamp) {
            data[key] = data[key].toDate();
        }
    }
    return data as UserData;
  }
  return null;
};

export const createUserDoc = async (uid: string, data: Omit<UserData, 'createdTime' | 'lastUpdate'>): Promise<UserData> => {
    // Use displayName from data if provided, otherwise fallback to email or 'Guest'
    const displayName = data.displayName || (data.email ? data.email.split('@')[0] : 'Guest');
    const userDoc: Omit<UserData, 'id'> = {
        ...data,
        displayName,
        createdTime: new Date(),
        lastUpdate: new Date(),
    };
    await db.collection('users').doc(uid).set(sanitizeForFirestore({
        ...userDoc,
        createdTime: firebase.firestore.FieldValue.serverTimestamp(),
        lastUpdate: firebase.firestore.FieldValue.serverTimestamp(),
    }));
    return (await getUserDoc(uid))!;
};

export const updateUserDoc = async (uid: string, data: Partial<UserData>): Promise<void> => {
    const userDocRef = db.collection('users').doc(uid);
    await userDocRef.update(sanitizeForFirestore({ ...data, lastUpdate: firebase.firestore.FieldValue.serverTimestamp() }));
};

export const getMedicines = async (uid: string): Promise<Medicine[]> => {
    const q = db.collection('users').doc(uid).collection('medicines').where('archive', '==', false);
    const querySnapshot = await q.get();
    return querySnapshot.docs.map(doc => fromFirestore<Medicine>(doc));
};

export const addMedicine = async (uid: string, medData: Omit<Medicine, 'id' | 'createdTime'>): Promise<Medicine> => {
    const medCollectionRef = db.collection('users').doc(uid).collection('medicines');
    const docRef = await medCollectionRef.add(sanitizeForFirestore({
        ...medData,
        createdTime: firebase.firestore.FieldValue.serverTimestamp(),
    }));
    const newDoc = await docRef.get();
    return fromFirestore<Medicine>(newDoc);
};

export const updateMedicine = async (uid:string, medId: string, data: Partial<Medicine>): Promise<void> => {
    const medDocRef = db.collection('users').doc(uid).collection('medicines').doc(medId);
    await medDocRef.update(sanitizeForFirestore(data));
};

export const deleteMedicine = async (uid: string, medId: string): Promise<void> => {
    const medDocRef = db.collection('users').doc(uid).collection('medicines').doc(medId);
    await medDocRef.delete();
};

export const logIntake = async (uid: string, logData: Omit<IntakeLog, 'id' | 'takenAt'>): Promise<IntakeLog> => {
    const logCollectionRef = db.collection('users').doc(uid).collection('intakeLogs');
    const docRef = await logCollectionRef.add({
        ...logData,
        takenAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    const newDoc = await docRef.get();
    return fromFirestore<IntakeLog>(newDoc);
};

export const deleteIntakeLog = async (uid: string, logId: string): Promise<void> => {
    const logDocRef = db.collection('users').doc(uid).collection('intakeLogs').doc(logId);
    await logDocRef.delete();
};

export const getIntakeLogs = async (uid: string): Promise<IntakeLog[]> => {
    const q = db.collection('users').doc(uid).collection('intakeLogs').orderBy('takenAt', 'desc');
    const querySnapshot = await q.get();
    return querySnapshot.docs.map(doc => fromFirestore<IntakeLog>(doc));
};

// --- CLOUD FUNCTIONS ---

const createCaregiverInviteFn = functions.httpsCallable('createCaregiverInvite');
export const createCaregiverInvite = async (): Promise<Relationship> => {
    const result = await createCaregiverInviteFn();
    const data = result.data as any;
    // Convert timestamps from function response
    Object.keys(data).forEach(key => {
        if (data[key] && data[key]._seconds) {
            data[key] = new firebase.firestore.Timestamp(data[key]._seconds, data[key]._nanoseconds).toDate();
        }
    });
    return data as Relationship;
};

const redeemCaregiverInviteFn = functions.httpsCallable('redeemCaregiverInvite');
export const redeemCaregiverInvite = async (code: string) => {
    const result = await redeemCaregiverInviteFn({ code });
    return result.data as { success: boolean, error?: string };
};

const updateRelationshipStatusFn = functions.httpsCallable('updateRelationshipStatus');

export const updateRelationshipStatus = async (relationshipId: string, status: 'active' | 'revoked') => {
    await updateRelationshipStatusFn({ relationshipId, status });
};