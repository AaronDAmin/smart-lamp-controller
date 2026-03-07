import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {
  clearAuthSession,
  createUser,
  getAuthSession,
  initDatabase,
  saveAuthSession,
  verifyUser,
} from '../services/localDb';

const AuthContext = createContext(null);

export const AuthProvider = ({children}) => {
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    const bootstrapAuth = async () => {
      await initDatabase();
      const sessionEmail = await getAuthSession();
      if (!mounted) {
        return;
      }
      if (sessionEmail) {
        setUser({email: sessionEmail});
      }
      setIsAuthReady(true);
    };
    bootstrapAuth();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = async ({email, password}) => {
    const userFound = await verifyUser(email, password);
    if (!userFound) {
      throw new Error('Email ou mot de passe invalide.');
    }
    await saveAuthSession(userFound.email);
    setUser({email: userFound.email});
  };

  const signUp = async ({email, password}) => {
    await createUser(email, password);
    await saveAuthSession(email.trim().toLowerCase());
    setUser({email: email.trim().toLowerCase()});
  };

  const signOut = async () => {
    await clearAuthSession();
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isAuthReady,
      signIn,
      signUp,
      signOut,
    }),
    [user, isAuthReady],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
