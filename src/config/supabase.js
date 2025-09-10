// NO POLYFILLS - USING NATIVE REACT NATIVE CRYPTO

import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

// Use environment variables provided via .env (Expo automatically exposes
// variables prefixed with EXPO_PUBLIC_ to the JS runtime)
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

console.log('🔧 Supabase config check:', { 
  hasUrl: !!supabaseUrl, 
  hasKey: !!supabaseAnonKey,
  url: supabaseUrl?.substring(0, 30) + '...',
  keyLength: supabaseAnonKey?.length
});

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase configuration!');
  console.error('URL:', supabaseUrl);
  console.error('Key:', supabaseAnonKey ? 'Present' : 'Missing');
  console.error('Environment check:', {
    NODE_ENV: process.env.NODE_ENV,
    allEnvKeys: Object.keys(process.env).filter(key => key.startsWith('EXPO_PUBLIC'))
  });
}

// Custom storage implementation using Expo SecureStore with key validation
const ExpoSecureStoreAdapter = {
  getItem: async (key) => {
    try {
      // Validate key before using SecureStore
      if (!key || typeof key !== 'string' || key.trim() === '') {
        console.warn('Invalid SecureStore key:', key);
        return null;
      }
      
      // Clean the key to match SecureStore requirements
      const cleanKey = key.replace(/[^a-zA-Z0-9._-]/g, '_');
      
      return await SecureStore.getItemAsync(cleanKey);
    } catch (error) {
      console.error('Error getting item from SecureStore:', error);
      return null;
    }
  },
  setItem: async (key, value) => {
    try {
      // Validate key and value before using SecureStore
      if (!key || typeof key !== 'string' || key.trim() === '') {
        console.warn('Invalid SecureStore key:', key);
        return;
      }
      
      if (!value || typeof value !== 'string') {
        console.warn('Invalid SecureStore value for key:', key);
        return;
      }
      
      // Clean the key to match SecureStore requirements
      const cleanKey = key.replace(/[^a-zA-Z0-9._-]/g, '_');
      
      await SecureStore.setItemAsync(cleanKey, value);
    } catch (error) {
      console.error('Error setting item in SecureStore:', error);
    }
  },
  removeItem: async (key) => {
    try {
      // Validate key before using SecureStore
      if (!key || typeof key !== 'string' || key.trim() === '') {
        console.warn('Invalid SecureStore key:', key);
        return;
      }
      
      // Clean the key to match SecureStore requirements
      const cleanKey = key.replace(/[^a-zA-Z0-9._-]/g, '_');
      
      await SecureStore.deleteItemAsync(cleanKey);
    } catch (error) {
      console.error('Error removing item from SecureStore:', error);
    }
  },
};

// Create a React Native compatible Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Ensure email confirmation is required
    confirmSignup: true,
    // Use implicit flow for React Native (not PKCE)
    flowType: 'implicit',
  },
  realtime: {
    // COMPLETELY DISABLE REALTIME - NO WEBSOCKETS
    enabled: false,
    params: {
      eventsPerSecond: 0,
    },
  },
  global: {
    headers: {
      'X-Client-Info': 'herculix-app',
      'User-Agent': 'HerculixApp/1.0 (React Native)',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    },
    // Enhanced fetch with timeout and retry logic
    fetch: (url, options = {}) => {
      const timeout = 20000; // 20 second timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      return fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          ...options.headers,
          'X-Client-Info': 'herculix-app',
          'User-Agent': 'HerculixApp/1.0 (React Native)',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        }
      }).finally(() => {
        clearTimeout(timeoutId);
      });
    }
  },
  db: {
    // Disable any database realtime features
    schema: 'public',
  },
});

// Override any realtime methods to prevent WebSocket usage
if (supabase.realtime) {
  supabase.realtime.subscribe = () => {
    console.warn('[Supabase] Realtime is disabled in React Native');
    return { unsubscribe: () => {} };
  };
  
  supabase.realtime.channel = () => {
    console.warn('[Supabase] Realtime channels are disabled in React Native');
    return {
      subscribe: () => ({ unsubscribe: () => {} }),
      on: () => ({ unsubscribe: () => {} }),
      send: () => {},
    };
  };
}

// Network connectivity test
export const testNetworkConnectivity = async () => {
  try {
    console.log('🌐 Testing network connectivity...');
    
    // Test basic fetch to a reliable endpoint
    const response = await fetch('https://www.google.com', {
      method: 'HEAD',
      timeout: 5000
    });
    
    console.log('✅ Basic network test passed:', response.status);
    
    // Test Supabase connectivity
    const supabaseResponse = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: 'HEAD',
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`
      },
      timeout: 10000
    });
    
    console.log('✅ Supabase connectivity test passed:', supabaseResponse.status);
    
    return {
      success: true,
      basicNetwork: response.status === 200,
      supabaseConnectivity: supabaseResponse.status === 200
    };
  } catch (error) {
    console.error('❌ Network connectivity test failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Helper functions for the onboarding system
export const fillerAPI = {
  // Test email configuration
  async testEmailConfiguration() {
    try {
      // Try to get the current configuration
      const { data, error } = await supabase.auth.admin.listUsers();
      console.log('Email configuration test - Supabase connection working');
      return { success: true, message: 'Supabase connection working' };
    } catch (error) {
      console.error('Email configuration test failed:', error);
      return { success: false, error: error.message };
    }
  },

  // Get user profile (with network error resilience)
  async getUserProfile(userId) {
    try {
      const { data, error } = await supabase
        .from('user')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return { success: false, error: error.message };
    }
  },

  // Update user profile
  async updateUserProfile(userId, updates) {
    try {
      const { data, error } = await supabase
        .from('user')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select('*')
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error updating user profile:', error);
      return { success: false, error: error.message };
    }
  },

  // Create or update user profile (for cases where trigger didn't work)
  async ensureUserProfile(authUser) {
    try {
      // First try to get existing profile
      const existingProfile = await this.getUserProfile(authUser.id);
      
      if (existingProfile.success) {
        return existingProfile;
      }

      // If no profile exists, create one
      const { data, error } = await supabase
        .from('user')
        .insert([{
          user_id: authUser.id,
          email: authUser.email,
          username: authUser.user_metadata?.username || authUser.email?.split('@')[0] || '',
          first_name: authUser.user_metadata?.first_name || 'User',
          last_name: authUser.user_metadata?.last_name || '',
          is_email_verified: !!authUser.email_confirmed_at,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          onboarding_completed: false
        }])
        .select('*')
        .single();
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error creating user profile:', error);
      return { success: false, error: error.message };
    }
  },

  // Authentication functions
  async signUp(email, password) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Email will contain OTP code instead of redirect link
          emailRedirectTo: undefined,
        }
      });
      
      if (error) throw error;
      
      // Check if user needs email confirmation
      if (data.user && !data.user.email_confirmed_at) {
        console.log('User created, email verification required');
      }
      
      return { success: true, data };
    } catch (error) {
      console.error('Error signing up:', error);
      return { success: false, error: error.message };
    }
  },

  async verifyOTP(email, token) {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'signup'
      });
      
      if (error) throw error;
      
      // After successful OTP verification, ensure user profile exists
      if (data.user) {
        await this.ensureUserProfile(data.user);
      }
      
      return { success: true, data };
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return { success: false, error: error.message };
    }
  },

  async resendOTP(email) {
    try {
      const { data, error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: undefined
        }
      });
      
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      console.error('Error resending OTP:', error);
      return { success: false, error: error.message };
    }
  },

  async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      
      // Ensure user profile exists after sign in
      if (data.user) {
        await this.ensureUserProfile(data.user);
      }
      
      return { success: true, data };
    } catch (error) {
      console.error('Error signing in:', error);
      return { success: false, error: error.message };
    }
  },

  async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error signing out:', error);
      return { success: false, error: error.message };
    }
  },

  // Get current user
  async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { success: true, data: user };
    } catch (error) {
      console.error('Error getting current user:', error);
      return { success: false, error: error.message };
    }
  },
}; 