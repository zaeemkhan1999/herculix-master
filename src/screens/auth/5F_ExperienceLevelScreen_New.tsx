import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { FitnessLevel } from '../../types/auth';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const ExperienceLevelScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedLevel, setSelectedLevel] = useState<FitnessLevel | null>(
    onboardingData.fitness_level || null
  );

  const handleLevelSelect = (level: FitnessLevel) => {
    setSelectedLevel(level);
    updateOnboardingData({ fitness_level: level });
  };

  const handleContinue = () => {
    if (selectedLevel) {
      navigation.navigate('5G_TrainTypeScreen');
    }
  };

  const experienceLevels = [
    {
      value: FitnessLevel.BEGINNER,
      title: 'Beginner',
      description: 'New to fitness, just starting your journey',
      icon: 'leaf' as const,
    },
    {
      value: FitnessLevel.INTERMEDIATE,
      title: 'Intermediate',
      description: '1-3 years experience with regular training',
      icon: 'fitness' as const,
    },
    {
      value: FitnessLevel.ADVANCED,
      title: 'Advanced',
      description: '3+ years of consistent training experience',
      icon: 'trophy' as const,
    },
    {
      value: FitnessLevel.EXPERT,
      title: 'Expert',
      description: 'Highly experienced athlete or trainer',
      icon: 'medal' as const,
    },
  ];

  return (
    <OnboardingLayout
      title="What's your experience level?"
      subtitle="This helps us create the perfect workout intensity for you."
      currentStep={6}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.optionsContainer}>
        {experienceLevels.map((level) => (
          <AppleStyleCard
            key={level.value}
            title={level.title}
            description={level.description}
            icon={level.icon}
            selected={selectedLevel === level.value}
            onPress={() => handleLevelSelect(level.value)}
            testID={`experience-${level.value}`}
          />
        ))}
      </View>
      
      <View style={styles.spacer} />
      
      <ContinueButton
        onPress={handleContinue}
        disabled={!selectedLevel}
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

export default ExperienceLevelScreen;
