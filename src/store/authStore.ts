import { create } from 'zustand';
import { UserProfile, UserRole } from '@/types/marketplace';
import { db } from '@/services/database';

interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  initAuth: () => Promise<void>;
  login: (email: string, password?: string) => Promise<boolean>;
  register: (data: { fullName: string; email: string; password?: string; collegeName: string; phone?: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, _get) => ({
  user: null,
  isLoading: true,
  error: null,

  initAuth: async () => {
    try {
      set({ isLoading: true });
      const user = await db.getCurrentUser();
      set({ user, isLoading: false });
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  login: async (email: string, password?: string) => {
    try {
      set({ isLoading: true, error: null });
      const user = await db.loginUser(email, password);
      set({ user, isLoading: false });
      return true;
    } catch (e: any) {
      set({ error: e.message || 'Login failed', isLoading: false });
      return false;
    }
  },

  register: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const user = await db.registerUser(data);
      set({ user, isLoading: false });
      return true;
    } catch (e: any) {
      set({ error: e.message || 'Registration failed', isLoading: false });
      return false;
    }
  },

  logout: async () => {
    try {
      set({ isLoading: true });
      await db.logout();
      set({ user: null, isLoading: false });
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  switchRole: async (role: UserRole) => {
    try {
      const updated = await db.switchRole(role);
      if (updated) {
        set({ user: { ...updated } });
      }
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  updateProfile: async (data: Partial<UserProfile>) => {
    try {
      const updated = await db.updateProfile(data);
      set({ user: { ...updated } });
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  clearError: () => set({ error: null }),
}));
