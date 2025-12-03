// FIX: Removed self-import that was causing name conflicts.

export interface User {
  uid: string;
  email: string | null;
  isAnonymous: boolean;
  emailVerified: boolean;
  reload: () => Promise<void>;
}

export interface UserData {
  email?: string;
  displayName?: string;
  photoURL?: string;
  createdTime: Date;
  timeZone: string;
  remindersOn: boolean;
  largeText: boolean;
  theme: 'light' | 'dark';
  lastUpdate: Date;
  isAnonymous: boolean;
  phoneNumber?: string;
  timeZonePref?: 'keep' | 'shift';
  onboardingComplete?: boolean;
  promptedForName?: boolean;
  termsAccepted?: boolean;
  lowMedicationAlertDays?: number; // Days remaining before user wants to be alerted
}

export type ScheduleType = 'daily' | 'weekly' | 'monthly';

export interface MedicineCatalogItem {
  id: string;
  name: string;
  synonyms: string[];
  alias_of?: string;
  // FIX: Add 'recent' to the tier type to allow for proper type checking of recent items.
  tier?: 'root' | 'variant' | 'brand' | 'recent';
  rank?: number;
  // FIX: Added optional properties to allow for custom entries in autocomplete suggestions.
  isCustomEntry?: boolean;
  originalQuery?: string;
  // Add debug fields
  debug_matchType?: string;
  debug_score?: number;
  confidence?: number;
}

export interface Medicine {
  id: string;
  uid: string;
  name:string;
  dosage: string;
  form?: string;
  scheduleType: ScheduleType;
  times: string[]; // "HH:mm"
  startDate: Date;
  endDate?: Date;
  weekdays?: number[]; // 0-6 (Sun-Sat)
  monthdays?: number[]; // 1-31
  colorHex?: string;
  instructions?: string;
  createdTime: Date;
  archive: boolean;
  catalog_id?: string | null;
  is_custom?: boolean;
  // Refill tracking fields
  quantity_on_hand?: number;
  daily_dose?: number;
  last_refill_date?: Date;
  low_medication_alert_days?: number; // Override user's default for this specific medicine
}

export type IntakeStatus = 'taken' | 'missed' | 'skipped';

export interface IntakeLog {
  id: string;
  uid: string;
  medId: string;
  medName?: string;
  dosage?: string;
  takenAt: Date;
  status: IntakeStatus;
  doseTime: string; // "HH:mm"
}

export interface DeviceToken {
  id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  updatedAt: Date;
}

export interface Dose {
    medId: string;
    name: string;
    dosage: string;
    time: string; // "HH:mm"
    form?: string;
    instructions?: string;
    colorHex?: string;
    status?: IntakeStatus;
    logId?: string;
    snoozedUntil?: Date;
}

// --- Caregiver Feature Types ---
export type RelationshipStatus = 'pending' | 'active' | 'revoked' | 'expired';

export interface Invite {
    id: string; // The code itself
    patient_uid: string;
    rel_ref: string; // "relationships/{relId}"
    status: 'pending' | 'claimed' | 'expired' | 'consumed';
    created_at: Date;
    expires_at: Date;
    attempts: number;
    claimed_by?: string;
    claimed_at?: Date;
}

export interface Relationship {
    id: string;
    patient_uid: string;
    patient_name: string;
    caregiver_uid?: string;
    caregiver_name?: string;
    caregiver_email?: string;
    status: RelationshipStatus;
    scopes: Array<'read_meds' | 'read_history'>;
    invite_code?: string;
    created_at: Date;
    updated_at?: Date;
    expires_at?: Date;
    initiated_by: 'patient';
    approved_at?: Date;
    revoked_at?: Date;
}

export interface PatientData {
    uid: string;
    name: string;
    status: RelationshipStatus;
    relationship_id: string;
}

export interface CaregiverData {
    uid: string;
    name: string;
    email?: string;
    status: RelationshipStatus;
    relationship_id: string;
}

export interface CareContextType {
    isViewingAsCaregiver: boolean;
    viewedPatient: { uid: string; name: string } | null;
    myPatients: PatientData[];
    myPendingPatients: PatientData[];
    myCaregivers: CaregiverData[];
    pendingCaregiverRequests: Relationship[];
    startViewingPatient: (patient: PatientData) => Promise<void>;
    stopViewingPatient: () => void;
    generateInvite: () => Promise<Relationship | null>;
    cancelInvite: (relationshipId: string) => Promise<void>;
    submitInviteCode: (code: string) => Promise<{ success: boolean; error?: string; }>;
    approveRequest: (relationshipId: string) => Promise<void>;
    declineOrRevoke: (relationshipId: string) => Promise<void>;
    loading: boolean;
}

// --- Scanner Types ---
export interface DosageCandidate {
    value: string;
    amount?: number;
    unit?: string;
    per_unit?: string | null;
    form_hint?: 'tablet' | 'capsule' | 'solution' | 'insulin' | 'cream' | 'patch' | 'ER' | 'XR' | 'SR';
    frequency_hint?: string | null;
    confidence: number;
    span?: [number, number] | null;
}

export interface ScanResult {
    nameCandidates: MedicineCatalogItem[];
    dosageCandidates: DosageCandidate[];
}
