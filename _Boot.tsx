import React, { useEffect, useState, PropsWithChildren } from "react";
import { auth } from "./firebaseConfig";

// Boot component: Waits for Firebase auth to initialize before rendering the app
// Note: Anonymous sign-in is handled by AuthContext, not here
const Boot: React.FC<PropsWithChildren<{}>> = ({ children }) => {
  const [ready, setReady] = useState(false);
  
  useEffect(() => {
    // Wait for auth to initialize
    // AuthContext will handle anonymous sign-in if needed
    const unsub = auth.onAuthStateChanged(() => {
      setReady(true);
    });
    return () => unsub();
  }, []);

  if (!ready) {
    return (
      <div style={{ padding: 24, textAlign: "center" }}>
        Loading…
      </div>
    );
  }

  return <>{children}</>;
}

export default Boot;