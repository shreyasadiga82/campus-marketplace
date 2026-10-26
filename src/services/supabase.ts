import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const isLiveSupabaseConfigured =
  supabaseUrl !== 'https://placeholder.supabase.co' &&
  !supabaseUrl.includes('placeholder') &&
  supabaseAnonKey !== 'placeholder-anon-key';

const memoryAuthStorage = new Map<string, string>();

const safeAuthStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        return await AsyncStorage.getItem(key);
      }
    } catch {}
    return memoryAuthStorage.get(key) || null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        await AsyncStorage.setItem(key, value);
      }
    } catch {}
    memoryAuthStorage.set(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      if (typeof window !== 'undefined' || (globalThis as any).nativeCallSyncHook) {
        await AsyncStorage.removeItem(key);
      }
    } catch {}
    memoryAuthStorage.delete(key);
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: safeAuthStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
