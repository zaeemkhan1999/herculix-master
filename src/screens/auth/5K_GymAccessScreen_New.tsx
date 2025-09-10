import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const GymAccessScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedAccess, setSelectedAccess] = useState<string | null>(
    onboardingData.gym_access || null
  );

  const handleAccessSelect = (access: string) => {
    setSelectedAccess(access);
    updateOnboardingData({ gym_access: access });
  };

  const handleContinue = () => {
    if (selectedAccess) {
      navigation.navigate('5M_SubscriptionChoiceScreen');
    }
  };

  const gymAccessOptions = [
    {
      value: 'full_gym',
      title: 'Full Gym Access',
      description: 'Complete gym with weights, machines, and cardio equipment',
      icon: 'business' as const,
    },
    {
      value: 'home_gym',
      title: 'Home Gym',
      description: 'Personal setup with basic equipment at home',
      icon: 'home' as const,
    },
    {
      value: 'minimal_equipment',
      title: 'Minimal Equipment',
      description: 'Bodyweight exercises with minimal gear',
      icon: 'fitness' as const,
    },
    {
      value: 'no_equipment',
      title: 'No Equipment',
      description: 'Bodyweight-only workouts anywhere, anytime',
      icon: 'body' as const,
    },
  ];

  return (
    <OnboardingLayout
      title="What's your gym situation?"
      subtitle="We'll design workouts that fit your available equipment and space."
      currentStep={8}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.optionsContainer}>
        {gymAccessOptions.map((option) => (
          <AppleStyleCard
            key={option.value}
            title={option.title}
            description={option.description}
            icon={option.icon}
            selected={selectedAccess === option.value}
            onPress={() => handleAccessSelect(option.value)}
            testID={`gym-access-${option.value}`}
          />
        ))}
      </View>
      
      <View style={styles.spacer} />
      
      <ContinueButton
        onPress={handleContinue}
        disabled={!selectedAccess}
      />
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  optionsContainer: {
    flex: 1,
  },
  spacer: {
    flex: 1,
  },
});

export default GymAccessScreen;
