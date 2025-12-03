import firebase from 'firebase/compat/app'; // Import firebase app module directly
import { auth, db } from "./firebaseConfig"; // Keep auth and db from firebaseConfig
import { User } from './types';

// Set Firebase authentication persistence to LOCAL.
// Using firebase.auth.Auth.Persistence.LOCAL is the correct way to access persistence constants
// when using the Firebase v9 compatibility layer.
auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

export const onAuthStateChanged = (callback: (user: (User & {displayName?: string | null}) | null) => void) => {
  return auth.onAuthStateChanged((firebaseUser) => {
    if (firebaseUser) {
      const { uid, email, isAnonymous, displayName, emailVerified } = firebaseUser;
      callback({ 
        uid, 
        email, 
        isAnonymous, 
        displayName, 
        emailVerified,
        reload: () => firebaseUser.reload() 
      });
    } else {
      callback(null);
    }
  });
};

export const deleteAccount = async (): Promise<void> => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("No user is currently signed in.");
    // First delete user's data from Firestore
    await db.collection('users').doc(currentUser.uid).delete();
    // Then delete the user from Auth
    await currentUser.delete();
};

export function currentUser() {
  return auth.currentUser;
}
export function isAnonymous() {
  const u = auth.currentUser;
  return !!u && !!u.isAnonymous;
}

export async function signInEmail(email: string, password: string) {
  try {
    return await auth.signInWithEmailAndPassword(email, password);
  } catch (e: any) {
    const code = e?.code || "";
    if (code === "auth/user-not-found" || code === "auth/invalid-credential") {
      throw new Error("No account found with that email. Try ‘Create account’.");
    }
    if (code === "auth/wrong-password") { 
      throw new Error("Wrong password. Try again or tap ‘Forgot password?’.");
    }
    if (code === "auth/too-many-requests") {
      throw new Error("Too many tries. Please wait a bit and try again.");
    }
    throw e; 
  }
}

export async function signUpEmail(email: string, password:string, displayName?: string) {
  try {
    console.log("🚀 Starting signUpEmail with:", { email, displayName });
    let userCredential;
    const currentUser = auth.currentUser;
    console.log("👤 Current user before signup:", currentUser?.uid, "isAnonymous:", currentUser?.isAnonymous);
    
    // Update profile BEFORE linking to ensure displayName is set when onAuthStateChanged fires
    if (displayName && currentUser) {
      console.log("📝 Updating profile with displayName:", displayName);
      await currentUser.updateProfile({ displayName });
      // Force a token refresh to ensure the updated profile is available
      await currentUser.getIdToken(true);
      console.log("✅ Profile updated, displayName is now:", currentUser.displayName);
    }
    
    if (currentUser && currentUser.isAnonymous) {
      console.log("🔗 Linking anonymous account to email credential");
      const cred = firebase.auth.EmailAuthProvider.credential(email, password);
      userCredential = await currentUser.linkWithCredential(cred);
      console.log("✅ Account linked. New isAnonymous:", userCredential.user?.isAnonymous);
    } else {
      console.log("📧 Creating new email/password account");
      userCredential = await auth.createUserWithEmailAndPassword(email, password);
      // If creating new account (not linking), update profile after creation
      if (displayName && userCredential.user) {
        await userCredential.user.updateProfile({ displayName });
      }
    }

    console.log("🎉 signUpEmail complete. User:", userCredential.user?.uid, "isAnonymous:", userCredential.user?.isAnonymous, "displayName:", userCredential.user?.displayName);
    
    // Send email verification with action code settings
    if (userCredential.user && !userCredential.user.emailVerified) {
      const actionCodeSettings = {
        url: `${window.location.origin}/#/profile`, // Return to profile page after verification
        handleCodeInApp: false, // Don't handle the code in the app, use Firebase default UI
      };
      
      try {
        await userCredential.user.sendEmailVerification(actionCodeSettings);
        console.log("📧 Email verification sent to:", email);
      } catch (emailError: any) {
        // Fallback for unauthorized domains
        if (emailError.code === 'auth/unauthorized-continue-uri') {
           console.warn("Domain not whitelisted. Sending generic verification email.");
           await userCredential.user.sendEmailVerification();
           console.log("📧 Generic verification email sent (no redirect)");
        } else {
           throw emailError; // Re-throw other errors to be handled by outer catch
        }
      }
    }
    
    return userCredential;
    
  } catch (e: any) {
    const code = e?.code || "";
    if (code === "auth/email-already-in-use") {
      throw new Error("An account with this email already exists. Tap 'Sign in' instead.");
    }
    if (code === "auth/weak-password") {
      throw new Error("Password is too weak. Try at least 8 characters.");
    }
    throw e;
  }
}

export async function updateAuthProfile(displayName: string) {
    const user = auth.currentUser;
    if (!user) throw new Error("No user is currently signed in.");
    return user.updateProfile({ displayName });
}

export async function signInGoogle() {
  const provider = new firebase.auth.GoogleAuthProvider();
  const currentUser = auth.currentUser;
  
  // If user is anonymous, link their account with Google instead of signing in
  if (currentUser && currentUser.isAnonymous) {
    console.log("🔗 Linking anonymous account to Google credential");
    const result = await currentUser.linkWithPopup(provider);
    console.log("✅ Account linked with Google. New isAnonymous:", result.user?.isAnonymous);
    return result;
  } else {
    console.log("📧 Signing in with Google");
    return auth.signInWithPopup(provider);
  }
}

// Phone-based Authentication (using phone as identifier, not SMS-based)
// For signup: verify phone with SMS once, then set password
// For signin: use phone+password (stored as email format: phone@phone.auth)

export async function setupRecaptcha(elementId: string): Promise<firebase.auth.RecaptchaVerifier> {
  console.log("🔐 Setting up reCAPTCHA on element:", elementId);
  
  // Clear any existing reCAPTCHA
  const container = document.getElementById(elementId);
  if (container) {
    container.innerHTML = '';
  }
  
  try {
    const recaptchaVerifier = new firebase.auth.RecaptchaVerifier(elementId, {
      size: 'invisible',
      callback: () => {
        console.log("✅ reCAPTCHA solved");
      },
      'error-callback': (error: any) => {
        console.error("❌ reCAPTCHA error:", error);
      }
    });
    
    // Render the reCAPTCHA widget
    await recaptchaVerifier.render();
    console.log("✅ reCAPTCHA rendered successfully");
    
    return recaptchaVerifier;
  } catch (e) {
    console.error("❌ Failed to setup reCAPTCHA:", e);
    throw new Error("Failed to initialize phone verification. Please try again.");
  }
}

export async function sendPhoneVerification(phoneNumber: string, recaptchaVerifier: firebase.auth.RecaptchaVerifier) {
  try {
    // Phone number must be in E.164 format (+1234567890)
    const confirmationResult = await auth.signInWithPhoneNumber(phoneNumber, recaptchaVerifier);
    return confirmationResult;
  } catch (e: any) {
    const code = e?.code || "";
    if (code === "auth/invalid-phone-number") {
      throw new Error("Invalid phone number. Use format: +1234567890");
    }
    if (code === "auth/too-many-requests" || e?.message?.includes("Too many requests")) {
      throw new Error("Too many SMS attempts. Please wait 10-15 minutes and try again, or use email signup instead.");
    }
    if (code === "auth/quota-exceeded") {
      throw new Error("SMS quota exceeded. Please try email signup instead.");
    }
    throw e;
  }
}

// Verify phone code and create account with password
export async function signUpPhone(confirmationResult: firebase.auth.ConfirmationResult, code: string, password: string, phoneNumber: string, displayName?: string) {
  try {
    console.log("📱 signUpPhone called with:", { code: code.substring(0, 2) + "****", phoneNumber, displayName });
    const currentUser = auth.currentUser;
    console.log("📱 Current user:", currentUser?.uid, "isAnonymous:", currentUser?.isAnonymous);
    
    // First verify the phone number with SMS code
    let userCredential;
    if (currentUser && currentUser.isAnonymous) {
      // Link phone credential to anonymous account
      console.log("📱 Linking phone to anonymous account");
      const credential = firebase.auth.PhoneAuthProvider.credential(
        confirmationResult.verificationId,
        code
      );
      userCredential = await currentUser.linkWithCredential(credential);
      console.log("📱 Phone linked successfully");
    } else {
      // Sign in with phone (creates new account if doesn't exist)
      console.log("📱 Confirming phone code");
      userCredential = await confirmationResult.confirm(code);
      console.log("📱 Phone confirmed successfully");
    }

    // Now link email/password credential using phone as email format
    // This allows future logins with phone+password without SMS
    const phoneEmail = phoneNumber.replace(/\+/g, '') + '@phone.auth';
    console.log("📱 Linking email/password:", phoneEmail);
    const emailCredential = firebase.auth.EmailAuthProvider.credential(phoneEmail, password);
    
    try {
      await userCredential.user!.linkWithCredential(emailCredential);
      console.log("📱 Email/password linked successfully");
    } catch (linkError: any) {
      // If already linked, that's okay
      console.log("📱 Email link error:", linkError?.code);
      if (linkError?.code !== 'auth/provider-already-linked') {
        throw linkError;
      }
    }

    // Update display name if provided
    if (displayName && userCredential.user) {
      console.log("📱 Updating display name:", displayName);
      await userCredential.user.updateProfile({ displayName });
      console.log("📱 Display name updated");
    }

    console.log("📱 signUpPhone completed successfully");
    return userCredential;
  } catch (e: any) {
    console.error("📱 signUpPhone error:", e);
    console.error("📱 Error code:", e?.code);
    const code = e?.code || "";
    if (code === "auth/invalid-verification-code") {
      throw new Error("Invalid code. Please try again.");
    }
    if (code === "auth/code-expired") {
      throw new Error("Code expired. Request a new one.");
    }
    throw e;
  }
}

// Sign in with phone and password (no SMS required after signup)
export async function signInPhone(phoneNumber: string, password: string) {
  try {
    // Convert phone to email format
    const phoneEmail = phoneNumber.replace(/\+/g, '') + '@phone.auth';
    return await auth.signInWithEmailAndPassword(phoneEmail, password);
  } catch (e: any) {
    const code = e?.code || "";
    if (code === "auth/user-not-found" || code === "auth/invalid-credential") {
      throw new Error("No account found with this phone number. Try 'Create account'.");
    }
    if (code === "auth/wrong-password") { 
      throw new Error("Wrong password. Try again.");
    }
    if (code === "auth/too-many-requests") {
      throw new Error("Too many tries. Please wait a bit and try again.");
    }
    throw e; 
  }
}

export async function resetPassword(email: string) {
  try {
    await auth.sendPasswordResetEmail(email);
    return { success: true };
  } catch (e: any) {
    const code = e?.code || "";
    if (code === "auth/user-not-found" || code === "auth/invalid-email") {
      throw new Error("No account found with this email address.");
    }
    if (code === "auth/too-many-requests") {
      throw new Error("Too many requests. Please try again later.");
    }
    throw e;
  }
}

export async function sendEmailVerification() {
  const user = auth.currentUser;
  if (!user) throw new Error("No user is currently signed in.");
  if (user.emailVerified) {
    throw new Error("Email is already verified.");
  }
  try {
    const actionCodeSettings = {
      url: window.location.origin, // Return to the current site after verification
      handleCodeInApp: false,
    };
    await user.sendEmailVerification(actionCodeSettings);
    return { success: true };
  } catch (e: any) {
    // Fallback: If domain is not whitelisted, send generic email without redirect
    if (e.code === 'auth/unauthorized-continue-uri') {
      console.warn("Domain not whitelisted for redirect. Sending generic verification email.");
      await user.sendEmailVerification();
      return { success: true };
    }

    const code = e?.code || "";
    if (code === "auth/too-many-requests") {
      throw new Error("Too many requests. Please wait a bit before requesting another verification email.");
    }
    throw e;
  }
}

export async function checkEmailVerified() {
  const user = auth.currentUser;
  if (!user) return false;
  await user.reload(); // Refresh user data
  return user.emailVerified;
}

export async function signOut() {
  return auth.signOut();
}