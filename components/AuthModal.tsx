import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import firebase from 'firebase/compat/app';
import {
  signInEmail, signUpEmail, resetPassword, signInGoogle, isAnonymous,
  setupRecaptcha, sendPhoneVerification, signUpPhone, signInPhone
} from "../auth";
import { useAuth } from "../hooks/useAuth";
import "./AuthModal.css";

type Mode = "signin" | "signup" | "reset" | "phone" | "phone-verify";
export default function AuthModal({ onClose, initialMode = "signin" as Mode }:{ onClose:()=>void; initialMode?:Mode }) {
  const { refreshUserData } = useAuth();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+1");
  const [verificationCode, setVerificationCode] = useState("");
  const [confirmationResult, setConfirmationResult] = useState<firebase.auth.ConfirmationResult | null>(null);
  const [isPhoneSignup, setIsPhoneSignup] = useState(true); // Track if creating new account or signing in
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string|undefined>();
  const [successMessage, setSuccessMessage] = useState<string|undefined>();
  const [showPassword, setShowPassword] = useState(false);

  const title = mode === "signin" ? "Sign in"
               : mode === "signup" ? "Create account"
               : mode === "phone" ? (isPhoneSignup ? "Create account with Phone" : "Sign in with Phone")
               : mode === "phone-verify" ? "Verify Phone Number"
               : "Reset password";

  async function handlePhoneSubmit(e: React.FormEvent) {
    e.preventDefault();
    console.log("📞 handlePhoneSubmit called, mode:", mode, "isPhoneSignup:", isPhoneSignup);
    console.log("📞 confirmationResult exists:", !!confirmationResult);
    try {
      setBusy(true);
      setErr(undefined);
      setSuccessMessage(undefined);

      if (isPhoneSignup) {
        // SIGNUP FLOW
        if (mode === "phone") {
          // Step 1: Send verification code
          console.log("📱 Step 1: Sending verification code to", phoneNumber);
          const recaptchaVerifier = await setupRecaptcha('recaptcha-container');
          console.log("📱 reCAPTCHA setup complete, sending phone verification");
          const result = await sendPhoneVerification(phoneNumber, recaptchaVerifier);
          console.log("📱 Verification code sent successfully");
          setConfirmationResult(result);
          setMode("phone-verify");
          setSuccessMessage("Code sent! Check your phone.");
        } else if (mode === "phone-verify" && confirmationResult) {
          // Step 2: Verify code and create account with password
          console.log("🔐 Verifying phone with code:", verificationCode.substring(0, 2) + "****");
          console.log("🔐 Password length:", password.length);
          console.log("🔐 Phone:", phoneNumber);
          console.log("🔐 Full name:", fullName);
          await signUpPhone(confirmationResult, verificationCode, password, phoneNumber, fullName);
          setSuccessMessage("Account created successfully!");
          await refreshUserData();
          await new Promise(resolve => setTimeout(resolve, 500));
          onClose();
        }
      } else {
        // SIGNIN FLOW - Just phone + password, no SMS
        await signInPhone(phoneNumber, password);
        setSuccessMessage("Successfully signed in!");
        await refreshUserData();
        await new Promise(resolve => setTimeout(resolve, 500));
        onClose();
      }
    } catch (e: any) {
      console.error("❌ Phone auth error:", e);
      console.error("❌ Error code:", e?.code);
      console.error("❌ Error message:", e?.message);
      setErr(e?.message || "Phone authentication failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      setBusy(true); setErr(undefined); setSuccessMessage(undefined);
      
      if (mode === "signin") {
        await signInEmail(email, password);
        setSuccessMessage("Successfully signed in!");
        console.log("📞 Calling refreshUserData after signin");
        await refreshUserData();
        // Wait for auth state to propagate
        await new Promise(resolve => setTimeout(resolve, 500));
        onClose();
      }
      
      if (mode === "signup") {
          if (!fullName.trim()) {
              setErr("Please enter your full name.");
              setBusy(false);
              return;
          }
          await signUpEmail(email, password, fullName);
          setSuccessMessage("Account created! Check your email to verify your address.");
          console.log("📞 Calling refreshUserData after signup");
          // Refresh user data to update the UI with the new authenticated state
          await refreshUserData();
          console.log("✅ refreshUserData complete, closing modal in 3 seconds");
          // Wait longer to let user see the verification message
          await new Promise(resolve => setTimeout(resolve, 3000));
          onClose();
      }
      
      if (mode === "reset") { 
        await resetPassword(email);
        setSuccessMessage("Password reset email sent! Check your inbox and spam folder.");
        // Don't auto-close, let user read the message
        setTimeout(() => {
          setMode("signin");
          setSuccessMessage(undefined);
        }, 4000);
        return;
      }
    } catch (e:any) {
      setErr(e?.message || "Something went wrong. Please try again.");
    } finally { 
      setBusy(false); 
    }
  }

  async function handleGoogle() {
    try { 
      setBusy(true); 
      setErr(undefined); 
      setSuccessMessage(undefined);
      await signInGoogle();
      setSuccessMessage("Successfully signed in with Google!");
      console.log("📞 Calling refreshUserData after Google signin");
      await refreshUserData();
      // Wait for auth state to propagate
      await new Promise(resolve => setTimeout(resolve, 500));
      onClose();
    }
    catch (e:any){ 
      setErr(e?.message||"Google sign-in failed"); 
    }
    finally { 
      setBusy(false); 
    }
  }

  useEffect(() => {
    console.log("AuthModal mounted");
    document.body.style.overflow = 'hidden';
    return () => {
      console.log("AuthModal unmounted");
      document.body.style.overflow = 'unset';
    };
  }, []);

  // Reset phone state when switching modes
  useEffect(() => {
    // Don't clear confirmationResult if we are just moving to verification step
    if (mode === 'phone-verify') return;
    
    setConfirmationResult(null);
    setVerificationCode("");
    if (mode === 'phone') {
      setPhoneNumber("+1"); // Reset to default +1
    }
  }, [mode]);

  const modalContent = (
    <div
      className="auth-modal-overlay fixed inset-0 flex items-center justify-center"
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <div className="auth-modal w-[92%] max-w-[480px]">
        {/* Close button removed to prevent accidental guest access */}
        <h2 className="text-2xl font-semibold mb-4">{title}</h2>

        {mode !== 'reset' && mode !== 'phone' && mode !== 'phone-verify' && (
          <div className="auth-modal-tab-switcher">
            <button
              className={`auth-modal-tab ${mode === "signin" ? "active" : ""}`}
              onClick={() => setMode("signin")}
            >
              Sign in
            </button>
            <button
              className={`auth-modal-tab ${mode === "signup" ? "active" : ""}`}
              onClick={() => setMode("signup")}
            >
              Create account
            </button>
          </div>
        )}

        {mode === 'phone' || mode === 'phone-verify' ? (
          <form onSubmit={handlePhoneSubmit}>
            {mode === 'phone' && (
              <>
                {isPhoneSignup && (
                  <div className="mb-4">
                    <label className="auth-modal-input-label">Full Name</label>
                    <input
                      className="auth-modal-input"
                      type="text"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      placeholder="Jane Doe"
                      required
                    />
                  </div>
                )}
                
                <div className="mb-4">
                  <label className="auth-modal-input-label">Phone Number</label>
                  <input
                    className="auth-modal-input"
                    type="tel"
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value)}
                    placeholder="+1234567890"
                    required
                  />
                  <p className="text-xs text-text-muted mt-1">Include country code (e.g., +1 for US)</p>
                </div>

                <div className="mb-4">
                  <label className="auth-modal-input-label">Password</label>
                  <div className="relative">
                    <input
                      className="auth-modal-input pr-10"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {isPhoneSignup && (
                  <p className="text-xs text-text-muted mb-4">
                    We'll send a verification code to confirm your number.
                  </p>
                )}
              </>
            )}

            {mode === 'phone-verify' && (
              <>
                <div className="mb-4">
                  <label className="auth-modal-input-label">Phone Number</label>
                  <input
                    className="auth-modal-input"
                    type="tel"
                    value={phoneNumber}
                    disabled
                    style={{ opacity: 0.6, cursor: 'not-allowed' }}
                  />
                </div>

                <div className="mb-4">
                  <label className="auth-modal-input-label">Password</label>
                  <input
                    className="auth-modal-input"
                    type="password"
                    value={password}
                    disabled
                    style={{ opacity: 0.6, cursor: 'not-allowed' }}
                  />
                  <p className="text-xs text-text-muted mt-1">Your password is saved</p>
                </div>

                <div className="mb-4">
                  <label className="auth-modal-input-label">Verification Code</label>
                  <input
                    className="auth-modal-input"
                    type="text"
                    value={verificationCode}
                    onChange={e => setVerificationCode(e.target.value)}
                    placeholder="123456"
                    required
                    autoFocus
                  />
                  <p className="text-xs text-text-muted mt-1">Enter the 6-digit code sent to {phoneNumber}</p>
                </div>
              </>
            )}

            <div id="recaptcha-container"></div>

            {err && <div className="text-red-600 dark:text-red-400 text-sm font-medium mb-2">{err}</div>}
            {successMessage && <div className="text-green-600 dark:text-green-400 text-sm font-medium mb-2">{successMessage}</div>}

            <button 
              type="submit" 
              disabled={busy} 
              className="auth-modal-button"
              onClick={(e) => {
                console.log("🔘 Submit button clicked, mode:", mode, "busy:", busy);
                console.log("🔘 Verification code:", verificationCode);
                console.log("🔘 Password:", password?.length, "chars");
              }}
            >
              {busy ? "Please wait..." : 
               mode === "phone-verify" ? "Verify & Create Account" :
               isPhoneSignup ? "Send Verification Code" : "Sign in"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="mb-4">
              <label className="auth-modal-input-label">Full Name</label>
              <input
                className="auth-modal-input"
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Jane Doe"
                required
              />
            </div>
          )}

          {mode !== 'reset' && (
            <>
              <div className="mb-4">
                <label className="auth-modal-input-label">Email</label>
                <input
                  className="auth-modal-input"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="auth-modal-input-label">Password</label>
                <div className="relative">
                  <input
                    className="auth-modal-input pr-10"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {mode === "reset" && (
            <>
              <p className="text-sm text-text-muted dark:text-gray-300 pb-2">Enter your email and we’ll send a reset link.</p>
              <div className="mb-4">
                <label className="auth-modal-input-label">Email</label>
                <input
                  className="auth-modal-input"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
            </>
          )}

          {err && <div className="text-red-600 dark:text-red-400 text-sm font-medium">{err}</div>}
          {successMessage && <div className="text-green-600 dark:text-green-400 text-sm font-medium">{successMessage}</div>}

          <button type="submit" disabled={busy} className="auth-modal-button">
            {busy ? "Please wait..." :
              mode === "signin" ? "Sign in" :
              mode === "signup" ? "Create account" : "Send reset link"}
          </button>
        </form>
        )}

        <div className="auth-modal-footer">
          {mode === 'signin' ? (
            // SIGN IN TAB - show forgot password, Google, and phone signin
            <>
              <a className="auth-modal-link" onClick={() => setMode("reset")}>Forgot password?</a>
              <span className="text-text-muted dark:text-gray-500">or</span>
              <a className="auth-modal-link" onClick={handleGoogle}>Use Google</a>
              <span className="text-text-muted dark:text-gray-500">or</span>
              <a className="auth-modal-link" onClick={() => { setMode("phone"); setIsPhoneSignup(false); }}>
                Sign in with Phone
              </a>
            </>
          ) : mode === 'signup' ? (
            // CREATE ACCOUNT TAB - show Google and phone signup (no forgot password)
            <>
              <a className="auth-modal-link" onClick={handleGoogle}>Use Google</a>
              <span className="text-text-muted dark:text-gray-500">or</span>
              <a className="auth-modal-link" onClick={() => { setMode("phone"); setIsPhoneSignup(true); }}>
                Create with Phone
              </a>
            </>
          ) : mode === 'phone' ? (
            // PHONE MODE - show back button and toggle between signup/signin
            <>
              <a className="auth-modal-link" onClick={() => setMode(isPhoneSignup ? "signup" : "signin")}>
                Back to {isPhoneSignup ? "create account" : "sign in"}
              </a>
              {isPhoneSignup && (
                <>
                  <span className="text-text-muted dark:text-gray-500 mx-2">•</span>
                  <a className="auth-modal-link" onClick={() => setIsPhoneSignup(false)}>
                    Already have a phone account? Sign in
                  </a>
                </>
              )}
              {!isPhoneSignup && (
                <>
                  <span className="text-text-muted dark:text-gray-500 mx-2">•</span>
                  <a className="auth-modal-link" onClick={() => setMode("reset")}>Forgot password?</a>
                </>
              )}
            </>
          ) : mode === 'phone-verify' ? (
            <a className="auth-modal-link" onClick={() => setMode("phone")}>Back</a>
          ) : mode === 'reset' ? (
            <a className="auth-modal-link" onClick={() => setMode("signin")}>Back to sign in</a>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}