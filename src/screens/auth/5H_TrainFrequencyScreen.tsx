import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AppleStyleCard } from '../../components/onboarding/AppleStyleCard';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';
import { FrequencySlider, VerticalPicker } from '../../components/onboarding';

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

  const numberEmojis = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣'];

  return (
    <OnboardingLayout
      title="How often can you train?"
      subtitle="Be realistic about your schedule. Consistency beats intensity!"
      currentStep={4}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.centerRow}>
        <VerticalPicker
          values={["1","2","3","4","5","6","7+"]}
          index={(selectedFrequency || 3) - 1}
          onChange={(i) => handleFrequencySelect(i + 1)}
        />
        <Text style={styles.suffix}> {selectedFrequency === 1 ? 'day a week' : 'days a week'}</Text>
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
  selectorContainer: {},
  spacer: {
    flex: 1,
  },
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 48,
  },
  suffix: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000000',
    marginLeft: 8,
  },
});

export default TrainFrequencyScreen;
