

import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useCare } from '../hooks/useCare';
import { Relationship } from '../types';
import Spinner from '../components/Spinner';
import Button from '../components/Button';
import ConfirmationModal from '../components/ConfirmationModal';
import Modal from '../components/Modal';

const Countdown: React.FC<{ expiry: Date }> = ({ expiry }) => {
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        const calculateTimeLeft = () => {
            const diff = +new Date(expiry) - +new Date();
            if (diff > 0) {
                const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
                const minutes = Math.floor((diff / 1000 / 60) % 60);
                const seconds = Math.floor((diff / 1000) % 60);
                return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            }
            return 'Expired';
        };

        setTimeLeft(calculateTimeLeft());
        const timer = setInterval(() => setTimeLeft(calculateTimeLeft()), 1000);
        return () => clearInterval(timer);
    }, [expiry]);

    return <span className="font-mono text-sm">{timeLeft}</span>;
}

const CaregiversPage: React.FC = () => {
    const { loading, myCaregivers, pendingCaregiverRequests, generateInvite, cancelInvite, approveRequest, declineOrRevoke } = useCare();
    const [activeInvite, setActiveInvite] = useState<Relationship | null>(null);
    const [actionToConfirm, setActionToConfirm] = useState<{ type: 'cancel' | 'approve' | 'decline' | 'revoke', relationship: Relationship } | null>(null);

    const pendingInvites = pendingCaregiverRequests.filter(r => !r.caregiver_uid);
    const pendingApprovals = pendingCaregiverRequests.filter(r => !!r.caregiver_uid);

    const handleInvite = async () => {
        const invite = await generateInvite();
        setActiveInvite(invite);
    };
    
    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(`Your MedTodo invite code is: ${code}`);
        alert('Copied to clipboard!');
    };
    
    const onConfirm = () => {
        if (!actionToConfirm) return;
        const { type, relationship } = actionToConfirm;
        switch (type) {
            case 'cancel':
                cancelInvite(relationship.id);
                break;
            case 'approve':
                approveRequest(relationship.id);
                break;
            case 'decline':
            case 'revoke':
                declineOrRevoke(relationship.id);
                break;
        }
        setActionToConfirm(null);
    }
    
    return (
        <div className="p-4 space-y-8">
            <NavLink to="/profile" className="text-accent-blue hover:underline mb-4 inline-block">&larr; Back to Profile</NavLink>
            <h1 className="text-3xl font-bold">My Caregivers</h1>
            <div className="mt-2 text-sm">
                <NavLink to="/care-for" className="text-accent-blue hover:underline">
                    Have a code? Join as a caregiver →
                </NavLink>
            </div>
            
            {loading ? <div className="flex justify-center"><Spinner /></div> : (
                <>
                    {/* Pending Approvals */}
                    {pendingApprovals.length > 0 && (
                        <div className="p-4 bg-accent-blue/10 dark:bg-blue-900/20 border-l-4 border-accent-blue rounded-lg">
                            <h2 className="text-xl font-semibold mb-4 text-accent-blue dark:text-blue-300">New Requests</h2>
                            <div className="space-y-3">
                                {pendingApprovals.map(rel => (
                                    <div key={rel.id} className="bg-surface-1 dark:bg-gray-800 p-3 rounded-md flex items-center justify-between">
                                        <div>
                                            <p><span className="font-semibold">{rel.caregiver_name}</span> wants to care for you.</p>
                                            {rel.caregiver_email && <p className="text-sm text-text-muted">{rel.caregiver_email}</p>}
                                        </div>
                                        <div className="flex space-x-2 flex-shrink-0 ml-4">
                                            <Button size="sm" variant="ghost" onClick={() => setActionToConfirm({ type: 'decline', relationship: rel })}>Decline</Button>
                                            <Button size="sm" onClick={() => setActionToConfirm({ type: 'approve', relationship: rel })}>Approve</Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Active Caregivers */}
                    <div>
                        <h2 className="text-xl font-semibold mb-4">Active Caregivers</h2>
                        {myCaregivers.length > 0 ? (
                            <div className="space-y-3">
                                {myCaregivers.map(cg => (
                                    <div key={cg.uid} className="bg-surface-1 dark:bg-gray-800 p-4 rounded-lg shadow-sm flex items-center justify-between">
                                        <div>
                                            <p className="font-medium">{cg.name}</p>
                                            {cg.email && <p className="text-sm text-text-muted">{cg.email}</p>}
                                        </div>
                                        <Button variant="danger" size="sm" onClick={() => setActionToConfirm({ type: 'revoke', relationship: { id: cg.relationship_id } as Relationship })}>Revoke</Button>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-text-muted">You haven't added any caregivers yet.</p>}
                    </div>

                    {/* Pending Invites */}
                    <div>
                        <h2 className="text-xl font-semibold mb-4">Pending Invites</h2>
                        {pendingInvites.length > 0 ? (
                            <div className="space-y-3">
                                {pendingInvites.map(invite => (
                                    <div key={invite.id} className="bg-surface-1 dark:bg-gray-800 p-4 rounded-lg shadow-sm flex items-center justify-between">
                                        <div>
                                            <p className="font-semibold">Invite Code: <span className="font-mono text-accent-blue">{invite.invite_code}</span></p>
                                            {invite.expires_at && <p className="text-xs text-text-muted">Expires in <Countdown expiry={invite.expires_at} /></p>}
                                        </div>
                                        <Button variant="ghost" size="sm" onClick={() => setActionToConfirm({ type: 'cancel', relationship: invite })}>Cancel</Button>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-text-muted">You have no pending invites.</p>}
                    </div>
                    
                    <div className="pt-4">
                        <Button onClick={handleInvite} className="w-full" size="lg">
                            + Invite a New Caregiver
                        </Button>
                    </div>
                </>
            )}

            <Modal isOpen={!!activeInvite} onClose={() => setActiveInvite(null)} title="Share this Invite Code">
                <div className="text-center space-y-4">
                    <p>This code is valid for 24 hours. Share it with the person you want to invite.</p>
                    <p className="text-5xl font-bold font-mono tracking-widest bg-gray-100 dark:bg-gray-700 py-4 rounded-lg">{activeInvite?.invite_code}</p>
                    {activeInvite?.expires_at && <p className="text-sm">Expires in <Countdown expiry={activeInvite.expires_at} /></p>}
                    <Button onClick={() => handleCopyCode(activeInvite?.invite_code || '')} className="w-full">Copy Code</Button>
                </div>
            </Modal>
            
            {actionToConfirm && (
                <ConfirmationModal
                    isOpen={!!actionToConfirm}
                    onClose={() => setActionToConfirm(null)}
                    onConfirm={onConfirm}
                    title={`${actionToConfirm.type.charAt(0).toUpperCase() + actionToConfirm.type.slice(1)}?`}
                    variant={['revoke', 'decline', 'cancel'].includes(actionToConfirm.type) ? 'danger' : 'primary'}
                    confirmText={actionToConfirm.type.charAt(0).toUpperCase() + actionToConfirm.type.slice(1)}
                >
                    <p>Are you sure you want to {actionToConfirm.type} this request/connection?</p>
                </ConfirmationModal>
            )}

        </div>
    );
};

export default CaregiversPage;