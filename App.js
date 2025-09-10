// Essential crypto polyfill for Supabase
import 'react-native-get-random-values';

import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { View, Text, StyleSheet } from 'react-native';
// Removed font loading - vector icons work automatically
import { supabase, testNetworkConnectivity } from './src/config/supabase';
import NetworkManager from './src/utils/networkUtils';
import { initializeRevenueCat } from './src/config/revenuecat';

// Contexts
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { OnboardingProvider, useOnboarding } from './src/contexts/OnboardingContext';

// Components
import { AppLoader } from './src/components/common/AppLoader';

// Intro Screens
import IntroScreen from './src/screens/IntroScreen';
import GetStartedScreen from './src/screens/GetStartedScreen';

// Auth Screens
import LoginScreen from './src/screens/auth/LoginScreen';
import CreateAccountScreen from './src/screens/auth/CreateAccountScreen';
import VerificationCodeScreen from './src/screens/auth/VerificationCodeScreen';

// Onboarding Start Screens
import OnboardingStartScreen from './src/screens/auth/OnboardingStartScreen';

// Onboarding Screens (existing)
import GenderScreen from './src/screens/auth/5A_GenderScreen';
import BirthdateScreen from './src/screens/auth/5B_BirthdateScreen';
import HeightWeightScreen from './src/screens/auth/5C_HeightWeightScreen';
import ExperienceLevelScreen from './src/screens/auth/5F_ExperienceLevelScreen';
import TrainTypeScreen from './src/screens/auth/5G_TrainTypeScreen';
import TrainFrequencyScreen from './src/screens/auth/5H_TrainFrequencyScreen';
import TrainLengthScreen from './src/screens/auth/5I_TrainLengthScreen';
import GoalScreen from './src/screens/auth/5J_GoalScreen';
import GymAccessScreen from './src/screens/auth/5K_GymAccessScreen';
import SubscriptionChoiceScreen from './src/screens/auth/5M_SubscriptionChoiceScreen';
import SubscriptionTrialScreen from './src/screens/auth/5M_SubscriptionTrialScreen';
import SubscriptionScreen from './src/screens/auth/SubscriptionScreen';
import PaymentScreen from './src/screens/auth/PaymentScreen';

const Stack = createStackNavigator();

// Import Main Tabs
import MainTabs from './src/screens/MainTabs';

// Main App Tabs - using our new MainTabs component

function AppNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const { user, loading: authLoading } = useAuth();
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(null);
  const { isProfileCompleted } = useOnboarding();
  const [networkTested, setNetworkTested] = useState(false);

  // Safety timeout to prevent infinite loading
  useEffect(() => {
    const timeout = setTimeout(() => {
      console.log('⚠️ Safety timeout reached - forcing app to load');
      setIsLoading(false);
      if (hasCompletedOnboarding === null) {
        setHasCompletedOnboarding(false); // Default to show auth/onboarding
      }
    }, 10000); // 10 second timeout

    return () => clearTimeout(timeout);
  }, [hasCompletedOnboarding]);

  // Test network connectivity on startup
  useEffect(() => {
    const runNetworkTest = async () => {
      try {
        const result = await testNetworkConnectivity();
        console.log('🌐 Network test result:', result);
        setNetworkTested(true);
      } catch (error) {
        console.error('🌐 Network test error:', error);
        setNetworkTested(true); // Continue even if test fails
      }
    };
    
    runNetworkTest();
  }, []);

  useEffect(() => {
    let mounted = true;

    const checkAuthStatus = async () => {
      try {
        console.log('Checking auth status...');
        
        // Don't proceed with onboarding check if still authenticating
        if (authLoading) {
          console.log('Still authenticating, waiting...');
          return;
        }

        if (!user) {
          console.log('No user found, showing auth screens');
          if (mounted) {
            setHasCompletedOnboarding(false);
            setIsLoading(false);
          }
          return;
        }

        // Initialize RevenueCat with user ID
        console.log('Initializing RevenueCat for user:', user.id);
        await initializeRevenueCat(user.id);

        console.log('User found, checking onboarding status for user:', user.id);

        // Check onboarding status from database with retry logic and better error handling
        let retryCount = 0;
        const maxRetries = 3;
        const retryDelay = 1000; // 1 second
        
        const fetchUserDataWithRetry = async () => {
          for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
              console.log(`Attempting to fetch user data (attempt ${attempt + 1}/${maxRetries + 1})`);
              
              const { data: userData, error: userError } = await supabase
                .from('user')
                .select('onboarding_completed, is_premium')
                .eq('user_id', user.id)
                .single();

              if (userError) {
                // Check if it's a network-related error
                const isNetworkError = userError.message?.includes('Network request failed') || 
                                     userError.message?.includes('Failed to fetch') ||
                                     userError.message?.includes('fetch') ||
                                     userError.code === 'NETWORK_ERROR';
                
                if (isNetworkError && attempt < maxRetries) {
                  console.log(`Network error on attempt ${attempt + 1}, retrying in ${retryDelay}ms...`);
                  await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
                  continue; // Retry
                }
                
                if (isNetworkError && attempt === maxRetries) {
                  console.warn('Network error after all retries, trying cached data');
                  // Try to use cached user data instead of defaulting
                  try {
                    const networkManager = NetworkManager.getInstance();
                    const cachedData = await networkManager.getCachedUserData(user.id);
                    if (cachedData && mounted) {
                      console.log('📱 Using cached user data for onboarding status');
                      setHasCompletedOnboarding(cachedData.onboarding_completed || false);
                      return;
                    }
                  } catch (cacheError) {
                    console.warn('Failed to get cached data:', cacheError);
                  }
                  
                  // Fallback to default state
                  if (mounted) {
                    setHasCompletedOnboarding(false); // Default to show onboarding
                  }
                  return;
                }
                
                console.error('Error fetching user data:', userError);
                if (mounted) {
                  // For non-network errors, assume onboarding not completed
                  setHasCompletedOnboarding(false);
                }
                return;
              }
              
              // Success case
              if (userData && mounted) {
                console.log('User onboarding status:', {
                  onboarding_completed: userData.onboarding_completed,
                  is_premium: userData.is_premium,
                  context_isProfileCompleted: isProfileCompleted
                });
                setHasCompletedOnboarding(userData.onboarding_completed || false);
                
                // Cache the successful data for offline use
                try {
                  const networkManager = NetworkManager.getInstance();
                  await networkManager.cacheUserData(user.id, userData);
                } catch (cacheError) {
                  console.warn('Failed to cache user data:', cacheError);
                }
              } else if (mounted) {
                console.log('No user data found, assuming onboarding not completed');
                setHasCompletedOnboarding(false);
              }
              return; // Success, exit retry loop
              
            } catch (networkError) {
              console.error(`Network error on attempt ${attempt + 1}:`, networkError);
              
              if (attempt < maxRetries) {
                console.log(`Retrying in ${retryDelay * (attempt + 1)}ms...`);
                await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
                continue; // Retry
              }
              
              // Final attempt failed
              console.warn('All retry attempts failed, using default state');
              if (mounted) {
                setHasCompletedOnboarding(false); // Default to show onboarding instead of signing out
              }
            }
          }
        };

        await fetchUserDataWithRetry();
      } catch (error) {
        console.error('Auth check error:', error);
        if (mounted) {
          setHasCompletedOnboarding(false);
        }
      } finally {
        if (mounted && !authLoading) {
          setIsLoading(false);
        }
      }
    };

    checkAuthStatus();

    return () => {
      mounted = false;
    };
  }, [user, authLoading]);

  // Also check onboarding status when the context profile completion changes
  useEffect(() => {
    if (isProfileCompleted && user) {
      console.log('Profile completed in context - rechecking onboarding status');
      setHasCompletedOnboarding(true);
    }
  }, [isProfileCompleted, user]);

  // Show loading if we're checking auth or onboarding status
  if (authLoading || isLoading || hasCompletedOnboarding === null) {
    return <AppLoader message="Starting Herculix..." />;
  }

  // Consider both database state and context state for onboarding completion
  const onboardingCompleted = hasCompletedOnboarding || isProfileCompleted;

  console.log('Navigation decision:', {
    user: !!user,
    hasCompletedOnboarding,
    isProfileCompleted,
    onboardingCompleted,
    authLoading,
    isLoading
  });

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: '#0B0B0E' },
        animationEnabled: true,
        gestureEnabled: false,
      }}
    >
      {!user ? (
        // Auth Stack - No user authenticated
        <>
          <Stack.Screen name="Intro" component={IntroScreen} />
          <Stack.Screen name="GetStarted" component={GetStartedScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="CreateAccount" component={CreateAccountScreen} />
          <Stack.Screen name="VerificationCode" component={VerificationCodeScreen} />
        </>
      ) : !onboardingCompleted ? (
        // Onboarding Stack - User authenticated but hasn't completed onboarding
        // This includes the subscription requirement at the end
        <>
          <Stack.Screen name="OnboardingStart" component={OnboardingStartScreen} />
          <Stack.Screen name="5A_GenderScreen" component={GenderScreen} />
          <Stack.Screen name="5B_BirthdateScreen" component={BirthdateScreen} />
          <Stack.Screen name="5C_HeightWeightScreen" component={HeightWeightScreen} />
          <Stack.Screen name="5F_ExperienceLevelScreen" component={ExperienceLevelScreen} />
          <Stack.Screen name="5G_TrainTypeScreen" component={TrainTypeScreen} />
          <Stack.Screen name="5H_TrainFrequencyScreen" component={TrainFrequencyScreen} />
          <Stack.Screen name="5I_TrainLengthScreen" component={TrainLengthScreen} />
          <Stack.Screen name="5J_GoalScreen" component={GoalScreen} />
          <Stack.Screen name="5K_GymAccessScreen" component={GymAccessScreen} />
          <Stack.Screen name="5M_SubscriptionChoiceScreen" component={SubscriptionChoiceScreen} />
          <Stack.Screen name="5M_SubscriptionTrialScreen" component={SubscriptionTrialScreen} />
          <Stack.Screen name="SubscriptionScreen" component={SubscriptionScreen} />
          <Stack.Screen name="PaymentScreen" component={PaymentScreen} />
        </>
      ) : (
        // Main App Stack - User authenticated, onboarding completed, and has subscription/trial
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} />
        </>
      )}
    </Stack.Navigator>
  );
}

// Main App Component
export default function App() {

  return (
    <NavigationContainer>
      <AuthProvider>
        <OnboardingProvider>
          <StatusBar style="dark" backgroundColor="#FFFFFF" />
          <AppNavigator />
        </OnboardingProvider>
      </AuthProvider>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  screenTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#F7F7F8',
    marginBottom: 8,
  },
  screenSubtitle: {
    fontSize: 16,
    color: '#F7F7F8',
    opacity: 0.8,
    textAlign: 'center',
  },
}); 