import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, fillerAPI } from '../config/supabase';
import { User } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeRevenueCat } from '../config/revenuecat';
import { retryNetworkOperation } from '../utils/networkUtils';

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp?: (email: string, password: string) => Promise<any>;
  verifyOtp?: (email: string, token: string, type: 'signup' | 'recovery' | 'invite' | 'magiclink' | 'email_change') => Promise<{ data: any; error: any }>;
  resetPassword?: (email: string) => Promise<any>;
  resendVerification?: (email: string) => Promise<any>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signIn: async () => {},
  signOut: async () => {},
  signUp: async () => {},
  verifyOtp: async () => ({ data: null, error: null }),
  resetPassword: async () => {},
  resendVerification: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper function to set user and initialize RevenueCat
  const setUserWithRevenueCat = async (newUser: User | null) => {
    setUser(newUser);
    if (newUser) {
      // Initialize RevenueCat with user ID
      try {
        await initializeRevenueCat(newUser.id);
        console.log('✅ RevenueCat initialized for user:', newUser.id);
      } catch (error) {
        console.error('❌ Failed to initialize RevenueCat:', error);
      }
    }
  };

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    console.log('🔍 Checking auth status...');
    setLoading(true);
    
    try {
      // First try to get the session from AsyncStorage
      const storedSession = await AsyncStorage.getItem('herculix_session');
      const storedRefreshToken = await AsyncStorage.getItem('herculix_refreshToken');
      
      if (storedSession && storedRefreshToken) {
        try {
          const session = JSON.parse(storedSession);
          console.log('📱 Found stored session, checking expiry...');
          
          // Check if the access token is expired or will expire soon (within 5 minutes)
          const expiresAt = session.expires_at * 1000; // Convert to milliseconds
          const now = Date.now();
          const fiveMinutes = 5 * 60 * 1000;
          
          if (expiresAt - now <= fiveMinutes) {
            console.log('🔄 Token expiring soon, attempting refresh...');
            try {
              const { data: { session: newSession }, error: refreshError } = await supabase.auth.refreshSession({
                refresh_token: storedRefreshToken
              });

              if (refreshError) {
                console.error('❌ Session refresh failed:', refreshError);
                await AsyncStorage.multiRemove([
                  'herculix_session',
                  'herculix_userToken',
                  'herculix_refreshToken',
                  'herculix_userData'
                ]);
              } else if (newSession) {
                console.log('✅ Token refreshed successfully');
                await AsyncStorage.setItem('herculix_session', JSON.stringify(newSession));
                await AsyncStorage.setItem('herculix_userToken', newSession.access_token);
                await AsyncStorage.setItem('herculix_refreshToken', newSession.refresh_token);
                await setUserWithRevenueCat(newSession.user);
              }
            } catch (refreshError) {
              console.error('❌ Error during token refresh:', refreshError);
              await AsyncStorage.multiRemove([
                'herculix_session',
                'herculix_userToken',
                'herculix_refreshToken',
                'herculix_userData'
              ]);
            }
          } else {
            console.log('✅ Session is still valid');
            await setUserWithRevenueCat(session.user);
          }
        } catch (parseError) {
          console.error('❌ Error parsing stored session:', parseError);
          await AsyncStorage.multiRemove([
            'herculix_session',
            'herculix_userToken',
            'herculix_refreshToken',
            'herculix_userData'
          ]);
        }
      }

      // Try to get current session from Supabase as double-check
      try {
        console.log('🔍 Double-checking with Supabase...');
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('⚠️ Get session error:', error);
          return;
        }

        if (session) {
          console.log('✅ Supabase session confirmed, updating stored data');
          await AsyncStorage.setItem('herculix_session', JSON.stringify(session));
          await AsyncStorage.setItem('herculix_userToken', session.access_token);
          if (session.refresh_token) {
            await AsyncStorage.setItem('herculix_refreshToken', session.refresh_token);
          }
          await setUserWithRevenueCat(session.user);
        }
      } catch (networkError) {
        console.warn('⚠️ Network error checking Supabase session:', networkError);
      }
    } catch (error: any) {
      console.error('❌ Auth check error:', error);
      await AsyncStorage.multiRemove([
        'herculix_session',
        'herculix_userToken', 
        'herculix_refreshToken',
        'herculix_userData'
      ]);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    console.log('🔐 Starting sign in for:', email);
    
    try {
      console.log('📡 Making Supabase auth request...');
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      console.log('📡 Auth response received:', {
        hasData: !!authData,
        hasUser: !!authData?.user,
        hasSession: !!authData?.session,
        hasError: !!authError
      });

      if (authError) {
        // Check if the error is due to unconfirmed email
        if (authError.message?.includes('Email not confirmed') || 
            authError.message?.includes('email_not_confirmed') ||
            authError.message?.includes('signup_disabled')) {
          const verificationError = new Error(`Your email hasn't been verified yet. Would you like us to resend the verification code to ${email}?`);
          (verificationError as any).code = 'EMAIL_NOT_VERIFIED';
          (verificationError as any).email = email;
          throw verificationError;
        }
        throw authError;
      }

      if (authData.session) {
        await AsyncStorage.setItem('herculix_session', JSON.stringify(authData.session));
        await AsyncStorage.setItem('herculix_userToken', authData.session.access_token);
        if (authData.session.refresh_token) {
          await AsyncStorage.setItem('herculix_refreshToken', authData.session.refresh_token);
        }
      }

      if (authData.user) {
        await AsyncStorage.setItem('herculix_userData', JSON.stringify(authData.user));
        await setUserWithRevenueCat(authData.user);
        
        // Ensure user profile exists with retry logic
        try {
          const profileResult = await retryNetworkOperation(
            () => fillerAPI.ensureUserProfile(authData.user),
            3, // max retries
            1000 // delay
          );
          if (profileResult.success) {
            console.log('✅ User profile verified on signin');
          } else {
            console.warn('⚠️ Profile verification returned error, but auth continues');
          }
        } catch (profileError) {
          console.warn('⚠️ Profile verification failed after retries, but auth continues:', profileError.message);
        }
      }

      console.log('🎉 Sign in completed successfully');
      
    } catch (error: any) {
      console.error('❌ Sign in error:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      // Clear all auth-related storage
      await AsyncStorage.multiRemove([
        'herculix_session',
        'herculix_userToken',
        'herculix_refreshToken',
        'herculix_userData'
      ]);
      
      setUser(null);
    } catch (error: any) {
      console.error('Sign out error:', error);
      // Even if sign out fails on server, clear local data
      await AsyncStorage.multiRemove([
        'herculix_session',
        'herculix_userToken',
        'herculix_refreshToken',
        'herculix_userData'
      ]);
      setUser(null);
    }
  };

  const signUp = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Sign up error:', error);
      throw error;
    }
  };

  const verifyOtp = async (email: string, token: string, type: 'signup' | 'recovery' | 'invite' | 'magiclink' | 'email_change' = 'signup') => {
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: type === 'signup' ? 'email' : type,
      });

      if (error) {
        return { data: null, error };
      }

      if (data.user) {
        await setUserWithRevenueCat(data.user);
        
        // For signup, ensure user profile exists
        if (type === 'signup') {
          try {
            await fillerAPI.ensureUserProfile(data.user);
            console.log('✅ User profile created/verified');
          } catch (profileError) {
            console.warn('⚠️ Failed to create user profile, but continuing with auth:', profileError);
          }
        }
      }

      return { data, error: null };
    } catch (error) {
      console.error('OTP verification error:', error);
      return { data: null, error };
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email);

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Reset password error:', error);
      throw error;
    }
  };

  const resendVerification = async (email: string) => {
    try {
      const { data, error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Resend verification error:', error);
      throw error;
    }
  };

  // Set up auth state change listener with protection against spurious SIGNED_OUT events
  useEffect(() => {
    let lastSignedOutTime = 0;
    
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔄 Auth state changed:', event, session ? 'with session' : 'no session');
      
      try {
        if (event === 'SIGNED_IN' && session) {
          console.log('✅ Processing SIGNED_IN event');
          await AsyncStorage.setItem('herculix_session', JSON.stringify(session));
          await AsyncStorage.setItem('herculix_userToken', session.access_token);
          if (session.refresh_token) {
            await AsyncStorage.setItem('herculix_refreshToken', session.refresh_token);
          }
          await setUserWithRevenueCat(session.user);
        } else if (event === 'SIGNED_OUT') {
          // Check if this SIGNED_OUT is happening too frequently (potential network issue)
          const now = Date.now();
          const timeSinceLastSignOut = now - lastSignedOutTime;
          lastSignedOutTime = now;
          
          if (timeSinceLastSignOut < 30000) { // Less than 30 seconds ago
            console.warn('⚠️ Ignoring rapid SIGNED_OUT event (likely network issue)');
            // Don't clear session for rapid sign-outs which are usually network-related
            return;
          }
          
          // Check if we have a valid stored session that's not expired
          const storedSession = await AsyncStorage.getItem('herculix_session');
          if (storedSession) {
            try {
              const session = JSON.parse(storedSession);
              const expiresAt = new Date(session.expires_at).getTime();
              const now = new Date().getTime();
              
              if (expiresAt > now) {
                console.warn('⚠️ Ignoring SIGNED_OUT - stored session is still valid');
                // Keep the user signed in if local session is still valid
                await setUserWithRevenueCat(session.user);
                return;
              }
            } catch (parseError) {
              console.error('Error parsing stored session during SIGNED_OUT check:', parseError);
            }
          }
          
          console.log('Processing SIGNED_OUT event');
          await AsyncStorage.multiRemove([
            'herculix_session',
            'herculix_userToken',
            'herculix_refreshToken',
            'herculix_userData'
          ]);
          setUser(null);
        } else if (event === 'TOKEN_REFRESHED' && session) {
          console.log('🔄 Processing TOKEN_REFRESHED event');
          await AsyncStorage.setItem('herculix_session', JSON.stringify(session));
          await AsyncStorage.setItem('herculix_userToken', session.access_token);
          if (session.refresh_token) {
            await AsyncStorage.setItem('herculix_refreshToken', session.refresh_token);
          }
          await setUserWithRevenueCat(session.user);
        }
      } catch (error) {
        console.error('❌ Error in auth state change handler:', error);
        // Don't throw or clear session data for auth state handler errors
        // This prevents network errors from causing unwanted sign-outs
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, signUp, verifyOtp, resetPassword, resendVerification }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider; 