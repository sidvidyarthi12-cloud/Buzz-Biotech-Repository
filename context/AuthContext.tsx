import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, UserData } from '../types';
import { onAuthStateChanged } from '../auth';
import { auth } from '../firebaseConfig';
import { 
  getUserDoc, 
  createUserDoc,
  updateUserDoc
} from '../services/firebase';

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  isAnonymous: boolean;
  refreshUserData: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  isAnonymous: true,
  refreshUserData: async () => {},
});

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUserData = useCallback(async () => {
    try {
      const currentUser = auth.currentUser;
      if (currentUser) {
        console.log("🔄 refreshUserData called - reloading user");
        await currentUser.reload();
        
        // Update the user state with fresh data
        const updatedUser: User = {
          uid: currentUser.uid,
          email: currentUser.email,
          isAnonymous: currentUser.isAnonymous,
          emailVerified: currentUser.emailVerified,
          reload: () => currentUser.reload()
        };
        
        console.log("✅ User reloaded:", updatedUser, "displayName:", currentUser.displayName);
        setUser(updatedUser);
        
        // Fetch user document
        const doc = await getUserDoc(currentUser.uid);
        if (doc) {
          console.log("📄 User doc fetched:", doc);
          
          // Check if user document needs updating
          if (doc.isAnonymous !== currentUser.isAnonymous || 
              doc.email !== currentUser.email || 
              (currentUser.displayName && doc.displayName !== currentUser.displayName)) {
            console.log("🔄 User doc needs update after refresh");
            await updateUserDoc(currentUser.uid, {
              isAnonymous: currentUser.isAnonymous,
              email: currentUser.email || undefined,
              displayName: currentUser.displayName || doc.displayName,
            });
            const updatedDoc = await getUserDoc(currentUser.uid);
            setUserData(updatedDoc!);
            console.log("✅ User doc updated:", updatedDoc);
          } else {
            setUserData(doc);
          }
        }
      }
    } catch (error) {
      console.error("Failed to refresh user data:", error);
      // Don't crash the app, just log the error
    }
  }, []); // Empty dependency array - function never changes

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(async (authUser) => {
      console.log("🔵 onAuthStateChanged fired:", authUser);
      setLoading(true);
      if (authUser) {
        // Reload the user to ensure we have the latest profile data
        // This is important after account linking or profile updates
        try {
          const currentUser = auth.currentUser;
          if (currentUser) {
            console.log("🔄 Reloading user. Before reload - isAnonymous:", currentUser.isAnonymous, "displayName:", currentUser.displayName);
            await currentUser.reload();
            // Update authUser with the refreshed data
            authUser = {
              uid: currentUser.uid,
              email: currentUser.email,
              isAnonymous: currentUser.isAnonymous,
              displayName: currentUser.displayName,
              emailVerified: currentUser.emailVerified,
              reload: () => currentUser.reload()
            };
            console.log("✅ After reload - isAnonymous:", currentUser.isAnonymous, "displayName:", currentUser.displayName, "email:", currentUser.email);
          }
        } catch (error) {
          console.error("Failed to reload user:", error);
        }
        
        console.log("📝 Setting user state:", authUser);
        setUser(authUser);
        let userDoc = null;
        
        try {
          userDoc = await getUserDoc(authUser.uid);
        } catch (error) {
          console.error("Failed to fetch user document:", error);
        }
        
        if (!userDoc) {
          // User document doesn't exist, create it
          try {
            const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const newUserDocData: Omit<UserData, 'createdTime' | 'lastUpdate'> = {
              displayName: authUser.displayName || undefined,
              email: authUser.email || undefined,
              isAnonymous: authUser.isAnonymous,
              remindersOn: true,
              largeText: false,
              theme: 'light',
              timeZone: timeZone || 'UTC',
              onboardingComplete: false,
            };
            userDoc = await createUserDoc(authUser.uid, newUserDocData);
            
            if (!userDoc) {
              console.error("Failed to create user document - userDoc is null");
              // Retry once after a delay
              await new Promise(resolve => setTimeout(resolve, 500));
              userDoc = await getUserDoc(authUser.uid);
            }
          } catch (error) {
            console.error("Failed to create user document:", error);
          }
        } else if (userDoc.isAnonymous !== authUser.isAnonymous || userDoc.email !== authUser.email || (authUser.displayName && userDoc.displayName !== authUser.displayName)) {
          // User document exists but auth state has changed (e.g., account was linked)
          // Update the user document to match the current auth state
          console.log("🔄 User document needs update. Current doc:", userDoc, "Auth user:", authUser);
          try {
            await updateUserDoc(authUser.uid, {
              isAnonymous: authUser.isAnonymous,
              email: authUser.email || undefined,
              displayName: authUser.displayName || userDoc.displayName,
            });
            console.log("✅ User document updated successfully");
            // Re-fetch the updated user document
            userDoc = await getUserDoc(authUser.uid);
            console.log("📄 Refetched user doc:", userDoc);
          } catch (error) {
            console.error("Failed to update user document after auth change:", error);
          }
        }
        
        if (userDoc) {
          console.log("✅ Setting userData:", userDoc);
          setUserData(userDoc);
          setLoading(false);
        } else {
          // If we still don't have userData, stay in loading state
          console.error("Unable to load or create user document, staying in loading state");
          setUserData(null);
          // Don't set loading to false - this will prevent the app from rendering
        }
      } else {
        // No authenticated user.
        // We no longer sign in anonymously. The app will handle the "no user" state
        // by showing a login screen.
        console.log("👤 No user found - waiting for sign in");
        setUser(null);
        setUserData(null);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    userData,
    loading,
    isAnonymous: user?.isAnonymous ?? true,
    refreshUserData,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
