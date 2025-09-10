// Custom Supabase client WITHOUT realtime functionality
import * as SecureStore from 'expo-secure-store';

// TEMPORARY: Hardcoded values for debugging (NO-REALTIME FILE)
console.log('🚨 WRONG FILE LOADED: supabase-no-realtime.js');
const supabaseUrl = 'https://mcomuscylliuwqkahjno.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1jb211c2N5bGxpdXdxa2Foam5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk0MDMyNTQsImV4cCI6MjA2NDk3OTI1NH0.38R-dINJmP6hoOb8LELglxBR8Fm_sx_TTbY5eqPoQjU';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('[Supabase] Missing URL or Anon Key. Check your .env configuration.');
}

// Custom storage implementation using Expo SecureStore
const ExpoSecureStoreAdapter = {
  getItem: async (key) => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error('Error getting item from SecureStore:', error);
      return null;
    }
  },
  setItem: async (key, value) => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error('Error setting item in SecureStore:', error);
    }
  },
  removeItem: async (key) => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('Error removing item from SecureStore:', error);
    }
  },
};

// Create a minimal Supabase client without realtime
const createMinimalSupabaseClient = () => {
  const client = {
    auth: {
      storage: ExpoSecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      confirmSignup: true,
      
      // Auth methods
      signUp: async (credentials) => {
        const response = await fetch(`${supabaseUrl}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify(credentials),
        });
        return response.json();
      },
      
      signInWithPassword: async (credentials) => {
        const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify(credentials),
        });
        return response.json();
      },
      
      signOut: async () => {
        const response = await fetch(`${supabaseUrl}/auth/v1/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
          },
        });
        return response.json();
      },
      
      getUser: async () => {
        const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
          headers: {
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
          },
        });
        return response.json();
      },
      
      verifyOtp: async (params) => {
        const response = await fetch(`${supabaseUrl}/auth/v1/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify(params),
        });
        return response.json();
      },
      
      resend: async (params) => {
        const response = await fetch(`${supabaseUrl}/auth/v1/resend`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
            'Authorization': `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify(params),
        });
        return response.json();
      },
    },
    
    from: (table) => ({
      select: (columns) => ({
        eq: (column, value) => ({
          single: async () => {
            const response = await fetch(
              `${supabaseUrl}/rest/v1/${table}?${column}=eq.${value}&select=${columns}`,
              {
                headers: {
                  'apikey': supabaseAnonKey,
                  'Authorization': `Bearer ${supabaseAnonKey}`,
                },
              }
            );
            const data = await response.json();
            return { data: data[0], error: null };
          },
        }),
      }),
      insert: (data) => ({
        select: (columns) => ({
          single: async () => {
            const response = await fetch(`${supabaseUrl}/rest/v1/${table}`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseAnonKey,
                'Authorization': `Bearer ${supabaseAnonKey}`,
                'Prefer': 'return=representation',
              },
              body: JSON.stringify(data),
            });
            const result = await response.json();
            return { data: result[0], error: null };
          },
        }),
      }),
      update: (updates) => ({
        eq: (column, value) => ({
          select: (columns) => ({
            single: async () => {
              const response = await fetch(
                `${supabaseUrl}/rest/v1/${table}?${column}=eq.${value}`,
                {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    'apikey': supabaseAnonKey,
                    'Authorization': `Bearer ${supabaseAnonKey}`,
                    'Prefer': 'return=representation',
                  },
                  body: JSON.stringify(updates),
                }
              );
              const result = await response.json();
              return { data: result[0], error: null };
            },
          }),
        }),
      }),
    }),
    
    // Mock realtime that does nothing
    realtime: {
      subscribe: () => ({ unsubscribe: () => {} }),
      channel: () => ({
        subscribe: () => ({ unsubscribe: () => {} }),
        on: () => ({ unsubscribe: () => {} }),
        send: () => {},
      }),
    },
  };
  
  return client;
};

export const supabase = createMinimalSupabaseClient();
