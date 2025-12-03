import React, { useState } from 'react';
import Modal from './Modal';
import Input from './Input';
import Button from './Button';
import Spinner from './Spinner';
import { useAuth } from '../hooks/useAuth';
// FIX: Auth functions should be imported from the auth service, not the firebase service.
import { signUpEmail } from '../auth';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ isOpen, onClose }) => {
  const { user, refreshUserData } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // FIX: Use the signUpEmail wrapper which handles both linking anonymous accounts and creating new ones.
      await signUpEmail(email, password);
      await refreshUserData();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to upgrade account.");
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Protect Your Data">
        <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">Create an account to save your medication schedule and access it from any device.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input 
                type="email"
                label="Email Address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
            />
            <Input 
                type="password"
                label="Password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                placeholder="••••••••"
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <div className="flex justify-end pt-2">
                <Button type="submit" disabled={loading}>
                    {loading ? <Spinner size="sm" /> : 'Save Account'}
                </Button>
            </div>
        </form>
    </Modal>
  );
};

export default UpgradeModal;
