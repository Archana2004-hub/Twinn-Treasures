import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  apiClient,
  extractErrorMessage,
  TOKEN_STORAGE_KEY,
} from '../services/apiClient';
import { connectSocket, disconnectSocket } from '../services/socket';
import { User } from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  initializing: boolean;
  signInUser: (email: string, password: string) => Promise<void>;
  registerUser: (payload: RegisterPayload) => Promise<void>;
  signInAdmin: (email: string, password: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateLocalUser: (nextUser: User) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  const applySession = useCallback(async (nextToken: string, nextUser: User) => {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    connectSocket(nextToken);
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    disconnectSocket();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (!storedToken) {
          if (mounted) setInitializing(false);
          return;
        }

        const res = await apiClient.get<{ user: User }>('/auth/me');
        if (mounted) {
          setToken(storedToken);
          setUser(res.data.user);
          connectSocket(storedToken);
        }
      } catch {
        await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
        disconnectSocket();
      } finally {
        if (mounted) setInitializing(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const signInUser = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await apiClient.post<{ token: string; user: User }>('/auth/login', {
          email: email.trim(),
          password,
        });
        await applySession(res.data.token, res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Unable to sign in'));
      }
    },
    [applySession]
  );

  const registerUser = useCallback(
    async (payload: RegisterPayload) => {
      try {
        const res = await apiClient.post<{ token: string; user: User }>(
          '/auth/register',
          payload
        );
        await applySession(res.data.token, res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Registration failed'));
      }
    },
    [applySession]
  );

  const signInAdmin = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await apiClient.post<{ token: string; user: User }>(
          '/auth/admin/login',
          { email: email.trim(), password }
        );
        await applySession(res.data.token, res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Admin authentication failed'));
      }
    },
    [applySession]
  );

  const refreshProfile = useCallback(async () => {
    const res = await apiClient.get<{ user: User }>('/auth/me');
    setUser(res.data.user);
  }, []);

  const updateLocalUser = useCallback((nextUser: User) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        signInUser,
        registerUser,
        signInAdmin,
        refreshProfile,
        updateLocalUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
