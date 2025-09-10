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
      emoji: '🌱',
    },
    {
      value: FitnessLevel.INTERMEDIATE,
      title: 'Intermediate',
      description: '1-3 years experience with regular training',
      emoji: '💪',
    },
    {
      value: FitnessLevel.ADVANCED,
      title: 'Advanced',
      description: '3+ years of consistent training experience',
      emoji: '🏆',
    },
    {
      value: FitnessLevel.EXPERT,
      title: 'Expert',
      description: 'Highly experienced athlete or trainer',
      emoji: '🥇',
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
      <View style={styles.contentContainer}>
        <View style={styles.optionsContainer}>
          {experienceLevels.map((level) => (
            <AppleStyleCard
              key={level.value}
              title={level.title}
              description={level.description}
              emoji={level.emoji}
              selected={selectedLevel === level.value}
              onPress={() => handleLevelSelect(level.value)}
              testID={`experience-${level.value}`}
            />
          ))}
        </View>
        
        <ContinueButton
          onPress={handleContinue}
          disabled={!selectedLevel}
        />
      </View>
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  optionsContainer: {
    paddingTop: 8,
  },
});

export default ExperienceLevelScreen;
