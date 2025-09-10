import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { WorkoutType } from '../../types/auth';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const TrainTypeScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedType, setSelectedType] = useState<WorkoutType | null>(
    onboardingData.workout_type || null
  );

  const handleTypeSelect = (type: WorkoutType) => {
    setSelectedType(type);
    updateOnboardingData({ workout_type: type });
  };

  const handleContinue = () => {
    if (selectedType) {
      navigation.navigate('5H_TrainFrequencyScreen');
    }
  };

  const workoutTypes = [
    {
      value: WorkoutType.STRENGTH,
      title: 'Strength Training',
      description: 'Weight lifting, resistance training, and muscle building',
      icon: 'barbell' as const,
    },
    {
      value: WorkoutType.CARDIO,
      title: 'Cardio',
      description: 'Running, cycling, swimming, and endurance activities',
      icon: 'heart' as const,
    },
    {
      value: WorkoutType.HIIT,
      title: 'HIIT',
      description: 'High-intensity interval training for maximum efficiency',
      icon: 'flash' as const,
    },
    {
      value: WorkoutType.YOGA,
      title: 'Yoga & Flexibility',
      description: 'Flexibility, balance, mindfulness, and mobility work',
      icon: 'body' as const,
    },
    {
      value: WorkoutType.MIXED,
      title: 'Mixed Training',
      description: 'Combination of different workout styles and methods',
      icon: 'fitness' as const,
    },
  ];

  return (
    <OnboardingLayout
      title="What type of training do you prefer?"
      subtitle="Choose the style that excites you most. We can always mix it up later!"
      currentStep={5}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.optionsContainer}>
        {workoutTypes.map((type) => (
          <AppleStyleCard
            key={type.value}
            title={type.title}
            description={type.description}
            icon={type.icon}
            selected={selectedType === type.value}
            onPress={() => handleTypeSelect(type.value)}
            testID={`workout-type-${type.value}`}
          />
        ))}
      </View>
      
      <View style={styles.spacer} />
      
      <ContinueButton
        onPress={handleContinue}
        disabled={!selectedType}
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

export default TrainTypeScreen;
