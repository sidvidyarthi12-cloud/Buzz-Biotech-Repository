

import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useCare } from '../hooks/useCare';
import Spinner from '../components/Spinner';
import Button from '../components/Button';
import Input from '../components/Input';

const CareForPage: React.FC = () => {
    const { loading, myPatients, myPendingPatients, submitInviteCode, startViewingPatient } = useCare();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmitCode = async (e: React.FormEvent) => {
        e.preventDefault();
        // Normalize the code on the client before sending
        const normalizedCode = code.trim().replace(/[-\s]/g, '').toUpperCase();
        if (normalizedCode.length < 6) { // Allow for codes that might be longer from user input before validation
            setError('Please enter a valid 6-character code.');
            return;
        }
        setError('');
        setIsSubmitting(true);
        try {
            const result = await submitInviteCode(normalizedCode);
            if (result.success) {
                setCode('');
                alert('Request sent! The patient will need to approve it.');
            } else {
                setError(result.error || 'An unexpected error occurred.');
            }
        } catch (err) {
            setError('An error occurred. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <div className="p-4 space-y-8">
            <NavLink to="/profile" className="text-accent-blue hover:underline mb-4 inline-block">&larr; Back to Profile</NavLink>
            <h1 className="text-3xl font-bold">People I Care For</h1>

            <div className="bg-surface-1 dark:bg-gray-800 p-6 rounded-lg shadow-sm">
                <h2 className="text-xl font-semibold mb-4">Add Someone</h2>
                <form onSubmit={handleSubmitCode} className="space-y-4">
                    <Input 
                        label="Enter 6-Digit Invite Code"
                        value={code}
                        onChange={e => setCode(e.target.value)}
                        placeholder="ABC-123"
                        maxLength={8} // Allow for dashes/spaces
                        required
                        error={error}
                    />
                    <div className="flex justify-end">
                        <Button type="submit" disabled={isSubmitting || code.trim().length < 6}>
                            {isSubmitting ? <Spinner size="sm" /> : 'Submit Code'}
                        </Button>
                    </div>
                </form>
            </div>

            {loading ? <div className="flex justify-center"><Spinner /></div> : (
                <div className="space-y-6">
                    {/* Pending Requests Section */}
                    {myPendingPatients.length > 0 && (
                        <div>
                            <h2 className="text-xl font-semibold mb-4">Pending Requests</h2>
                            <div className="space-y-3">
                                {myPendingPatients.map(patient => (
                                    <div key={patient.uid} className="bg-surface-1 dark:bg-gray-800 p-4 rounded-lg shadow-sm flex items-center justify-between opacity-70">
                                        <div>
                                            <p className="font-medium">{patient.name}</p>
                                        </div>
                                        <span className="text-sm text-text-muted italic">Pending patient approval</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* My Patients Section */}
                    <div>
                        <h2 className="text-xl font-semibold mb-4">My Patients</h2>
                        {myPatients.length > 0 ? (
                            <div className="space-y-3">
                                {myPatients.map(patient => (
                                    <div key={patient.uid} className="bg-surface-1 dark:bg-gray-800 p-4 rounded-lg shadow-sm flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">{patient.name}</p>
                                            <p className="text-sm capitalize text-secondary">{patient.status}</p>
                                        </div>
                                        <Button onClick={() => startViewingPatient(patient)} size="sm">View Schedule</Button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            myPendingPatients.length === 0 && (
                                <p className="text-text-muted text-center py-8">You are not caring for anyone yet. Enter an invite code to get started.</p>
                            )
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CareForPage;