import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import AuthModal from './AuthModal';

interface OnboardingProps {
  onComplete: () => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const { isAnonymous } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");

  const handleAuthSuccess = () => {
    setIsAuthModalOpen(false);
    onComplete();
  };

  const openAuth = (mode: "signin" | "signup") => {
      setAuthMode(mode);
      setIsAuthModalOpen(true);
  };

  const buttonStyle = {
      padding: '0.75rem',
      borderRadius: '0.5rem',
      backgroundColor: '#2F3A4A',
      color: 'white',
      fontWeight: 600,
      border: 'none',
      cursor: 'pointer',
      width: '100%',
      marginBottom: '1rem',
      fontSize: '1rem'
  };

  return (
    <div className="fixed inset-0 bg-background dark:bg-gray-900 flex flex-col items-center justify-center p-6 text-center font-sans">
      
      <div className="w-full max-w-sm flex flex-col items-center mb-12">
        <img src="/icon-192.png" alt="Buzz Biotech" className="w-32 h-32 mb-4 rounded-2xl shadow-lg" />
        <h1 className="text-2xl font-bold text-primary dark:text-white">Welcome to Buzz Biotech</h1>
      </div>
      
      <div className="w-full max-w-sm">
            <button 
                onClick={() => openAuth('signup')}
                style={buttonStyle}
            >
                Start Here
            </button>
      </div>

      {isAuthModalOpen && (
        <AuthModal initialMode={authMode} onClose={handleAuthSuccess} />
      )}
    </div>
  );
};

export default Onboarding;