import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase configuration. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in Wheelix/.env.local.',
  );
}

const serverStorage = new Map<string, string>();
const storage = Platform.OS === 'web'
  ? typeof window === 'undefined'
    ? {
        getItem: async (key: string) => serverStorage.get(key) ?? null,
        setItem: async (key: string, value: string) => { serverStorage.set(key, value); },
        removeItem: async (key: string) => { serverStorage.delete(key); },
      }
    : {
        getItem: async (key: string) => window.localStorage.getItem(key),
        setItem: async (key: string, value: string) => { window.localStorage.setItem(key, value); },
        removeItem: async (key: string) => { window.localStorage.removeItem(key); },
      }
  : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === 'web',
  },
});