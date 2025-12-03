import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../hooks/useAuth';
import { sendEmailVerification } from '../auth';
import { updateUserDoc } from '../services/firebase';
import Button from './Button';
import Spinner from './Spinner';
import MedicineCard from './MedicineCard';

interface TermsAndVerificationProps {
  onComplete: () => void;
}

const TermsAndVerification: React.FC<TermsAndVerificationProps> = ({ onComplete }) => {
  const { user, userData, refreshUserData } = useAuth();
  const [step, setStep] = useState<'terms' | 'verify'>('terms');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [showTermsContent, setShowTermsContent] = useState<'tos' | 'privacy' | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Check if user is phone-authenticated (skip email verification for phone users)
  // Phone users either have @phone.auth email OR email is null (if email linking failed)
  const isPhoneAuth = user?.email?.endsWith('@phone.auth') || (!user?.email && !user?.isAnonymous);

  // If user is already verified and accepted terms, complete immediately
  React.useEffect(() => {
    // Phone users are considered verified (they verified via SMS)
    const isVerified = user?.emailVerified || isPhoneAuth;
    
    if (isVerified && userData?.termsAccepted) {
      onComplete();
    } else if (userData?.termsAccepted && !isPhoneAuth) {
      // Only move to verify step if NOT a phone user
      setStep('verify');
    }
  }, [user?.emailVerified, userData?.termsAccepted, isPhoneAuth, onComplete]);

  const handleAcceptTerms = async () => {
    if (!user || !termsAccepted) return;
    setLoading(true);
    setError(null); // Clear any previous errors
    try {
      console.log("📝 Accepting terms for user:", user.uid, "isPhoneAuth:", isPhoneAuth);
      await updateUserDoc(user.uid, { termsAccepted: true });
      console.log("✅ Terms accepted in Firestore");
      await refreshUserData();
      console.log("✅ User data refreshed");
      
      // Phone users skip email verification (already verified via SMS)
      if (isPhoneAuth) {
        console.log("📱 Phone user - completing onboarding");
        onComplete();
      } else {
        console.log("📧 Email user - moving to verification step");
        setStep('verify');
      }
    } catch (err) {
      console.error("❌ Failed to accept terms:", err);
      setError("Failed to save your preference. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendVerification = async () => {
    setLoading(true);
    setError(null);
    try {
      await sendEmailVerification();
      setEmailSent(true);
    } catch (err: any) {
      console.error("Failed to send verification email:", err);
      setError(err.message || "Failed to send verification email.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckVerification = async () => {
    setLoading(true);
    try {
      await user?.reload();
      if (user?.emailVerified) {
        onComplete();
      } else {
        setError("Email not verified yet. Please check your inbox and click the link.");
      }
    } catch (err) {
      console.error("Failed to reload user:", err);
      setError("Failed to check verification status.");
    } finally {
      setLoading(false);
    }
  };

  const renderContent = () => {
    if (showTermsContent === 'tos') {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">Terms of Service</h3>
            <button onClick={() => setShowTermsContent(null)} className="text-primary font-medium">Close</button>
          </div>
          <div className="text-sm text-text-muted space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <p>Last Updated: 11/03/2025</p>
            <p>By using the Buzz Biotech application ("Service"), you agree to be bound by the following terms and conditions ("Terms of Service").</p>
            <h4 className="font-bold">1. Acceptable Use</h4>
            <p>You agree to use Buzz Biotech as a personal tool for managing medication reminders. You are responsible for entering accurate information and for your own medical care, decisions, and treatment.</p>
            <h4 className="font-bold">2. Medical Disclaimer</h4>
            <p className="text-red-500">Buzz Biotech is a reminder tool only; it is not a medical device. The Service is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of information from this Service.</p>
            <h4 className="font-bold">3. Account Security</h4>
            <p>You are responsible for maintaining the security of your account and password. Buzz Biotech cannot and will not be liable for any loss or damage resulting from your failure to comply with this security obligation.</p>
            <h4 className="font-bold">4. Limitation of Liability</h4>
            <p>You expressly understand and agree that Buzz Biotech shall not be liable for any direct, indirect, incidental, special, consequential, or exemplary damages — including, but not limited to, damages for loss of profits, goodwill, use, data, or other intangible losses — resulting from the use or inability to use the Service.</p>
            <h4 className="font-bold">5. Changes to Terms</h4>
            <p>We reserve the right to update and change these Terms of Service at any time without notice. Continued use of the Service after any such changes constitutes your consent to those changes.</p>
            <h4 className="font-bold">6. Contact Us</h4>
            <p>If you have any questions about these Terms, please contact us at <a href="mailto:BuzzBiotech@gmail.com" className="text-primary">📧 BuzzBiotech@gmail.com</a>.</p>
          </div>
        </div>
      );
    }

    if (showTermsContent === 'privacy') {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold">Privacy Policy</h3>
            <button onClick={() => setShowTermsContent(null)} className="text-primary font-medium">Close</button>
          </div>
          <div className="text-sm text-text-muted space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            <p>Last Updated: 11/03/2025</p>
            <p>Welcome to Buzz Biotech. We are committed to protecting your privacy. This Privacy Policy explains how we collect, use, and share information about you when you use our app.</p>
            <h4 className="font-bold">1. Information We Collect</h4>
            <p>We only store data that is essential for the functionality of the Buzz Biotech app. All data is stored securely in a Firebase project under your control.</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Account Data:</strong> If you create an account, we store your authentication UID and email address. For guest users, only a temporary UID is stored on-device.</li>
              <li><strong>Medication Data:</strong> All information you enter about your medicines, including names, dosages, schedules, and intake history, is stored under your user UID.</li>
              <li><strong>Device Tokens:</strong> If you enable push notifications, we store a unique token for your device to send you reminders. This token is not linked to your personal identity.</li>
            </ul>
            <h4 className="font-bold">2. How We Use Your Information</h4>
            <p>Your data is used exclusively to provide and improve the Service. Specifically:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>To securely store and display your medication schedule.</li>
              <li>To send you reminders via push notifications if you have enabled them.</li>
              <li>To sync your data across devices if you have created a permanent account.</li>
            </ul>
            <h4 className="font-bold">3. Data Sharing</h4>
            <p><strong>We do not sell, trade, or share your personal or health data with any third parties.</strong> Your data is stored in a Firebase project controlled by Buzz Biotech, and its privacy is governed by Google's Firebase privacy policies.</p>
            <h4 className="font-bold">4. Data Deletion</h4>
            <p>You have full control over your data. You can delete your account and all associated information at any time from the Profile screen in the app. This action is permanent and irreversible. If you need assistance, you can contact us directly.</p>
            <h4 className="font-bold">5. Contact Us</h4>
            <p>If you have any questions about this Privacy Policy, please contact us at <a href="mailto:BuzzBiotech@gmail.com" className="text-primary">📧 BuzzBiotech@gmail.com</a>.</p>
          </div>
        </div>
      );
    }

    if (step === 'terms') {
      return (
        <div className="space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-primary">Welcome to Buzz Biotech</h1>
          </div>

          <MedicineCard className="text-left">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex items-center h-6">
                  <input
                    id="terms-checkbox"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="w-5 h-5 text-primary border-gray-300 rounded focus:ring-primary"
                  />
                </div>
                <label htmlFor="terms-checkbox" className="text-sm text-text-muted leading-6">
                  I have read and agree to the <span onClick={() => setShowTermsContent('tos')} className="text-[#2563EB] underline font-medium cursor-pointer">Terms of Service</span> and <span onClick={() => setShowTermsContent('privacy')} className="text-[#2563EB] underline font-medium cursor-pointer">Privacy Policy</span>.
                </label>
              </div>
            </div>
          </MedicineCard>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button 
            onClick={handleAcceptTerms}
            disabled={loading || !termsAccepted}
            className="w-full mx-auto block shadow-xl hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
            {loading ? <Spinner size="sm" /> : "Continue"}
          </button>
        </div>
      );
    }

    // Verify Step
    return (
      <div className="space-y-6 text-center">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Verify your Email</h1>
          <p className="text-text-muted">
            We've sent a verification link to <span className="font-semibold text-foreground">{user?.email}</span>.
          </p>
        </div>

        <div className="space-y-5 pt-4">
          <button 
            onClick={handleCheckVerification}
            disabled={loading}
            className="w-full mx-auto block shadow-xl hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ 
              backgroundColor: '#2F3A4A',
              color: '#ffffff',
              padding: '12px 36px',
              fontSize: '14px',
              fontWeight: '600',
              borderRadius: '50px',
              border: '1px solid transparent',
              cursor: 'pointer',
              maxWidth: '320px',
              marginBottom: '20px'
            }}
          >
            {loading ? <Spinner size="sm" className="mr-2" /> : null}
            I've Verified My Email
          </button>

          {!emailSent ? (
            <button 
              onClick={handleSendVerification}
              disabled={loading}
              className="w-full mx-auto block hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ 
                backgroundColor: 'transparent',
                color: '#2F3A4A',
                padding: '12px 36px',
                fontSize: '14px',
                fontWeight: '600',
                borderRadius: '50px',
                border: '1px solid #2F3A4A',
                cursor: 'pointer',
                maxWidth: '320px'
              }}
            >
              {loading ? <Spinner size="sm" /> : "Resend Verification Link"}
            </button>
          ) : (
            <div className="text-green-600 text-sm font-medium flex items-center justify-center gap-2 py-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Link Sent!
            </div>
          )}
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        
        <button 
          onClick={() => window.location.reload()}
          className="text-sm text-text-muted hover:text-primary underline mt-4"
        >
          Refresh Page
        </button>
      </div>
    );
  };

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 9998,
          animation: 'fadeIn 0.2s ease-out'
        }}
      />

      {/* Modal Content - Slide up from bottom */}
      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: '80px', // Above bottom nav
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
          paddingBottom: '16px'
        }}
      >
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '24px',
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.15)',
            width: '100%',
            maxWidth: '400px',
            margin: '0 20px', // Explicit margin for spacing
            pointerEvents: 'auto',
            maxHeight: '80vh',
            overflowY: 'auto',
            animation: 'slideUp 0.3s ease-out',
          }}
          className="dark:bg-gray-800"
        >
          {renderContent()}
        </div>
      </div>
    </>,
    document.body
  );
};

export default TermsAndVerification;
