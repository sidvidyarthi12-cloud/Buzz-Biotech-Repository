import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { auth } from '../firebaseConfig';
import Spinner from '../components/Spinner';

const AuthActionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const oobCode = searchParams.get('oobCode');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleAction = async () => {
      // If no code, show error
      if (!oobCode) {
        // Allow viewing the page for testing if no params
        if (!mode) {
            setStatus('loading'); // Just stay loading or show placeholder?
            // Actually, let's just show error if accessed directly
            setStatus('error');
            setMessage('Invalid verification link.');
            return;
        }
        setStatus('error');
        setMessage('Missing verification code.');
        return;
      }

      try {
        if (mode === 'verifyEmail') {
          await auth.applyActionCode(oobCode);
          setStatus('success');
        } else {
            // Handle other modes like resetPassword if needed
            setStatus('error');
            setMessage('Invalid action mode. Only email verification is supported here.');
        }
      } catch (error: any) {
        console.error(error);
        setStatus('error');
        setMessage(error.message || 'Verification failed. The link may be invalid or expired.');
      }
    };

    handleAction();
  }, [mode, oobCode]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full bg-surface-1 dark:bg-gray-800 p-8 rounded-2xl shadow-xl text-center">
        {status === 'success' ? (
          <div className="space-y-6">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-foreground">Email Verified!</h2>
            <p className="text-text-muted text-lg">
              Please go back to your app to see changes.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
             <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-foreground">Verification Failed</h2>
            <p className="text-red-500">{message}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthActionPage;
