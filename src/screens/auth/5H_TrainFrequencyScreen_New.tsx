import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const TrainFrequencyScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedFrequency, setSelectedFrequency] = useState<number | null>(
    onboardingData.training_frequency || null
  );

  const handleFrequencySelect = (frequency: number) => {
    setSelectedFrequency(frequency);
    updateOnboardingData({ training_frequency: frequency });
  };

  const handleContinue = () => {
    if (selectedFrequency) {
      navigation.navigate('5I_TrainLengthScreen');
    }
  };

  const frequencies = [
    {
      value: 1,
      title: '1 day per week',
      description: 'Light activity, perfect for getting started',
      icon: 'calendar' as const,
    },
    {
      value: 2,
      title: '2 days per week',
      description: 'Balanced approach for beginners',
      icon: 'calendar' as const,
    },
    {
      value: 3,
      title: '3 days per week',
      description: 'Great for building consistent habits',
      icon: 'calendar' as const,
    },
    {
      value: 4,
      title: '4 days per week',
      description: 'Serious about fitness and seeing results',
      icon: 'calendar' as const,
    },
    {
      value: 5,
      title: '5 days per week',
      description: 'High commitment for faster progress',
      icon: 'calendar' as const,
    },
    {
      value: 6,
      title: '6+ days per week',
      description: 'Maximum dedication and athletic goals',
      icon: 'calendar' as const,
    },
  ];

  return (
    <OnboardingLayout
      title="How often can you train?"
      subtitle="Be realistic about your schedule. Consistency beats intensity!"
      currentStep={4}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.optionsContainer}>
        {frequencies.map((freq) => (
          <AppleStyleCard
            key={freq.value}
            title={freq.title}
            description={freq.description}
            icon={freq.icon}
            selected={selectedFrequency === freq.value}
            onPress={() => handleFrequencySelect(freq.value)}
            testID={`frequency-${freq.value}`}
          />
        ))}
      </View>
      
      <View style={styles.spacer} />
      
      <ContinueButton
        onPress={handleContinue}
        disabled={!selectedFrequency}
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

export default TrainFrequencyScreen;
