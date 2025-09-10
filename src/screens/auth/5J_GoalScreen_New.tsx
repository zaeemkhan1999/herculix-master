import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { FitnessGoal } from '../../types/auth';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const GoalScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedGoal, setSelectedGoal] = useState<FitnessGoal | null>(
    onboardingData.fitness_goal || null
  );

  const handleGoalSelect = (goal: FitnessGoal) => {
    setSelectedGoal(goal);
    updateOnboardingData({ fitness_goal: goal });
  };

  const handleContinue = () => {
    if (selectedGoal) {
      navigation.navigate('5K_GymAccessScreen');
    }
  };

  const fitnessGoals = [
    {
      value: FitnessGoal.WEIGHT_LOSS,
      title: 'Lose Weight',
      description: 'Burn fat and get leaner with cardio and strength training',
      icon: 'trending-down' as const,
    },
    {
      value: FitnessGoal.MUSCLE_GAIN,
      title: 'Build Muscle',
      description: 'Gain strength and muscle mass with progressive training',
      icon: 'barbell' as const,
    },
    {
      value: FitnessGoal.GENERAL_FITNESS,
      title: 'General Fitness',
      description: 'Improve overall health, energy, and well-being',
      icon: 'heart' as const,
    },
    {
      value: FitnessGoal.STRENGTH,
      title: 'Build Strength',
      description: 'Increase your power and lifting capabilities',
      icon: 'fitness' as const,
    },
    {
      value: FitnessGoal.ENDURANCE,
      title: 'Improve Endurance',
      description: 'Enhance stamina and cardiovascular performance',
      icon: 'speedometer' as const,
    },
    {
      value: FitnessGoal.FLEXIBILITY,
      title: 'Increase Flexibility',
      description: 'Improve mobility, balance, and range of motion',
      icon: 'body' as const,
    },
  ];

  return (
    <OnboardingLayout
      title="What's your main goal?"
      subtitle="We'll customize your training plan to help you achieve this objective."
      currentStep={7}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.optionsContainer}>
        {fitnessGoals.map((goal) => (
          <AppleStyleCard
            key={goal.value}
            title={goal.title}
            description={goal.description}
            icon={goal.icon}
            selected={selectedGoal === goal.value}
            onPress={() => handleGoalSelect(goal.value)}
            testID={`goal-${goal.value}`}
          />
        ))}
      </View>
      
      <View style={styles.spacer} />
      
      <ContinueButton
        onPress={handleContinue}
        disabled={!selectedGoal}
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

export default GoalScreen;
