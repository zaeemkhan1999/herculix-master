import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const TrainLengthScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedLength, setSelectedLength] = useState<number | null>(
    onboardingData.training_length || null
  );

  const handleLengthSelect = (length: number) => {
    setSelectedLength(length);
    updateOnboardingData({ training_length: length });
  };

  const handleContinue = () => {
    if (selectedLength) {
      navigation.navigate('5J_GoalScreen');
    }
  };

  const trainingLengths = [
    {
      value: 15,
      title: '15 minutes',
      description: 'Quick, efficient workouts for busy schedules',
      icon: 'timer' as const,
    },
    {
      value: 30,
      title: '30 minutes',
      description: 'Balanced sessions with good results',
      icon: 'timer' as const,
    },
    {
      value: 45,
      title: '45 minutes',
      description: 'Comprehensive workouts for serious training',
      icon: 'timer' as const,
    },
    {
      value: 60,
      title: '60 minutes',
      description: 'Full sessions for maximum muscle development',
      icon: 'timer' as const,
    },
    {
      value: 90,
      title: '90+ minutes',
      description: 'Extended training for advanced athletes',
      icon: 'timer' as const,
    },
  ];

  return (
    <OnboardingLayout
      title="How long can you train?"
      subtitle="Choose the session length that fits your lifestyle and goals."
      currentStep={6}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.optionsContainer}>
        {trainingLengths.map((length) => (
          <AppleStyleCard
            key={length.value}
            title={length.title}
            description={length.description}
            icon={length.icon}
            selected={selectedLength === length.value}
            onPress={() => handleLengthSelect(length.value)}
            testID={`train-length-${length.value}`}
          />
        ))}
      </View>
      
      <View style={styles.spacer} />
      
      <ContinueButton
        onPress={handleContinue}
        disabled={!selectedLength}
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

export default TrainLengthScreen;
