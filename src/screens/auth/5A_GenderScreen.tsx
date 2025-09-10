import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { Gender } from '../../types/auth';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';

const GenderScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [selectedGender, setSelectedGender] = useState<Gender | null>(
    onboardingData.gender || null
  );

  const handleGenderSelect = (gender: Gender) => {
    setSelectedGender(gender);
    updateOnboardingData({ gender });
  };

  const handleContinue = () => {
    if (selectedGender) {
      navigation.navigate('5B_BirthdateScreen');
    }
  };

  const genderOptions = [
    {
      value: 'male' as Gender,
      label: 'Male',
      emoji: '👨',
      description: 'Biological male',
    },
    {
      value: 'female' as Gender,
      label: 'Female',
      emoji: '👩',
      description: 'Biological female',
    },
    {
      value: 'non-binary' as Gender,
      label: 'Non-binary',
      emoji: '🧑',
      description: 'Non-binary or other',
    },
    {
      value: 'prefer-not-to-say' as Gender,
      label: 'Prefer not to say',
      emoji: '🤐',
      description: 'Keep this private',
    }
  ];

  return (
    <OnboardingLayout
      title="Nice to meet you!"
      subtitle="What's your gender? This helps us provide more accurate fitness recommendations."
      currentStep={1}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.contentContainer}>
        <View style={styles.optionsContainer}>
          {genderOptions.map((option) => (
            <AppleStyleCard
              key={option.value}
              title={option.label}
              description={option.description}
              emoji={option.emoji}
              selected={selectedGender === option.value}
              onPress={() => handleGenderSelect(option.value)}
              testID={`gender-${option.value}`}
            />
          ))}
        </View>
        
        <ContinueButton
          onPress={handleContinue}
          disabled={!selectedGender}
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

export default GenderScreen;
