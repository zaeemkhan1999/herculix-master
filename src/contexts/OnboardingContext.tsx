import React, { createContext, useContext, useState, ReactNode } from 'react';
import { OnboardingInput } from '../types/auth';
import { supabase } from '../config/supabase';
import { retryNetworkOperation } from '../utils/networkUtils';

interface OnboardingContextType {
  onboardingData: Partial<OnboardingInput>;
  updateOnboardingData: (data: Partial<OnboardingInput>) => void;
  submitOnboarding: (isPremium?: boolean, isTrialStarted?: boolean) => Promise<{ success: boolean; error?: string }>;
  completeOnboarding: () => void;
  isProfileCompleted: boolean;
  setIsProfileCompleted: (value: boolean) => void;
  isSubmitting: boolean;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [onboardingData, setOnboardingData] = useState<Partial<OnboardingInput>>({});
  const [isProfileCompleted, setIsProfileCompleted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateOnboardingData = (data: Partial<OnboardingInput>) => {
    setOnboardingData(prev => ({ ...prev, ...data }));
  };

  const completeOnboarding = () => {
    setIsProfileCompleted(true);
  };

  const submitOnboarding = async (isPremium?: boolean, isTrialStarted?: boolean) => {
    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('No authenticated user found');
      }

      console.log('Submitting onboarding data:', onboardingData);
      console.log('Is premium:', isPremium);
      console.log('Is trial started:', isTrialStarted);
      
      const updateData: any = {
        onboarding_completed: true,
        updated_at: new Date().toISOString()
      };

      if (isPremium !== undefined) {
        updateData.is_premium = isPremium;
        console.log('Setting premium status to:', isPremium);
      }

      if (isTrialStarted && !isPremium) {
        updateData.is_premium = false;
        console.log('User started trial but is not premium');
      }

      // Add onboarding data fields
      if (onboardingData.gender) updateData.gender = onboardingData.gender;
      if (onboardingData.date_of_birth) updateData.date_of_birth = onboardingData.date_of_birth;
      if (onboardingData.height_cm) updateData.height_cm = onboardingData.height_cm;
      if (onboardingData.weight_kg) updateData.weight_kg = onboardingData.weight_kg;
      if (onboardingData.fitness_level) updateData.fitness_level = onboardingData.fitness_level;
      if (onboardingData.fitness_goal) updateData.fitness_goal = onboardingData.fitness_goal;
      if (onboardingData.split) updateData.split = onboardingData.split;
      if (onboardingData.gym_access) updateData.gym_access = onboardingData.gym_access;
      if (onboardingData.default_gym_id) updateData.default_gym_id = onboardingData.default_gym_id;
      if (onboardingData.yolked_coaching) updateData.yolked_coaching = onboardingData.yolked_coaching;
      if (onboardingData.training_frequency_per_week) updateData.training_frequency_per_week = onboardingData.training_frequency_per_week;
      if (onboardingData.training_duration) updateData.training_duration = onboardingData.training_duration;

      // Handle location data
      if (onboardingData.last_latitude) updateData.location_lat = onboardingData.last_latitude;
      if (onboardingData.last_longitude) updateData.location_lng = onboardingData.last_longitude;
      if (onboardingData.location_permission !== undefined) {
        updateData.location_sharing = onboardingData.location_permission;
        updateData.location_updated_at = new Date().toISOString();
      }

      console.log('Update data being sent:', updateData);

      // Try to update user profile in database with retry logic
      try {
        await retryNetworkOperation(async () => {
          const { error: updateError } = await supabase
            .from('user')
            .update(updateData)
            .eq('user_id', user.id);

          if (updateError) {
            console.error('Update error:', updateError);
            throw updateError;
          }
        }, 4, 2000); // Increased retries and delay for better reliability

        // If gym access is provided and default_gym_id is provided, create gym history
        if (onboardingData.gym_access && onboardingData.default_gym_id) {
          try {
            const userGymId = `ug_${user.id}_${onboardingData.default_gym_id}`;
            const { error: gymError } = await supabase
              .from('user_gym_history')
              .insert({
                user_gym_id: userGymId,
                user_id: user.id,
                gym_id: onboardingData.default_gym_id,
                first_visit: new Date().toISOString(),
                last_visit: new Date().toISOString(),
                visit_count: 1,
                is_favorite: true,
              });

            if (gymError) {
              console.error('Gym history error:', gymError);
              // Don't throw here, just log - gym history is not critical for onboarding completion
            }
          } catch (gymError) {
            console.error('Gym history network error:', gymError);
            // Don't throw here, gym history is not critical
          }
        }

        setIsProfileCompleted(true);
        
        console.log('✅ Onboarding submission successful - triggering navigation refresh');
        console.log('✅ User premium status:', isPremium);
        console.log('✅ Onboarding completed:', true);
        
        // Trigger auth state change to refresh app navigation
        try {
          const { error: refreshError } = await supabase.auth.refreshSession();
          if (refreshError) {
            console.warn('Session refresh warning:', refreshError);
            // This is not critical for onboarding completion, just log it
          }
        } catch (refreshError) {
          console.warn('Session refresh network error:', refreshError);
          // This is not critical for onboarding completion, just log it
        }
        
        return { success: true };
      } catch (networkError) {
        console.error('❌ Network error during onboarding submission:', networkError);
        
        // Even if network fails, we should mark onboarding as completed locally
        // since the user has premium access and the purchase was successful
        if (isPremium) {
          console.log('⚠️ Network failed but user has premium - marking onboarding as completed locally');
          setIsProfileCompleted(true);
          
          return { 
            success: false, 
            error: 'Network error - premium access active but profile not saved',
            premiumActive: true 
          };
        }
        
        throw networkError; // Re-throw if not premium user
      }
    } catch (error) {
      console.error('❌ Onboarding submission error:', error);
      setIsProfileCompleted(false); // Reset on error
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <OnboardingContext.Provider value={{ 
      onboardingData, 
      updateOnboardingData, 
      submitOnboarding,
      completeOnboarding,
      isProfileCompleted,
      setIsProfileCompleted,
      isSubmitting
    }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
} 