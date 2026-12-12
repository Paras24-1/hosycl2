'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'owner' | 'manager' | 'staff' | null;

export interface AuthUser {
  id?: string;
  name: string;
  role: 'owner' | 'manager' | 'staff';
  title: string;
  canEdit: boolean;
  canDelete: boolean;
  canPay: boolean;
  loginTime: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  role: UserRole;
  user: AuthUser | null;
  canEdit: boolean;
  canDelete: boolean;
  canPay: boolean;
  loginWithPin: (pin: string) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  logout: () => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'jobwork_erp_auth_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && (parsed.role === 'owner' || parsed.role === 'manager' || parsed.role === 'staff')) {
          setUser({
            ...parsed,
            canEdit: parsed.role === 'owner' ? true : Boolean(parsed.canEdit),
            canDelete: parsed.role === 'owner' ? true : Boolean(parsed.canDelete),
            canPay: parsed.role === 'owner' ? true : Boolean(parsed.canPay),
          });
        }
      }
    } catch (e) {
      console.error('Error reading auth state from localStorage:', e);
    }
  }, []);

  const loginWithPin = async (
    pin: string
  ): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
    const cleanPin = pin.trim();
    try {
      const res = await fetch('/api/production/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleanPin }),
      });
      const json = await res.json();
      if (json.success && json.user) {
        setUser(json.user);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(json.user));
        return { success: true, role: json.user.role };
      }
      return { success: false, error: json.error || 'Invalid PIN code' };
    } catch {
      return { success: false, error: 'Connection error while verifying PIN' };
    }
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error(e);
    }
  };

  const isAuthenticated = !!user;
  const role: UserRole = user?.role || null;
  const canEdit = role === 'owner' ? true : Boolean(user?.canEdit);
  const canDelete = role === 'owner' ? true : Boolean(user?.canDelete);
  const canPay = role === 'owner' ? true : Boolean(user?.canPay);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        role,
        user,
        canEdit,
        canDelete,
        canPay,
        loginWithPin,
        logout,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
