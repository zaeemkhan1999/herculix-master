import React, { useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { VerticalPicker } from '../../components/onboarding/VerticalPicker';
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

  const lengthValues = [15,30,45,60,90];

  return (
    <OnboardingLayout
      title="How long can you train?"
      subtitle="Choose the session length that fits your lifestyle and goals."
      currentStep={6}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.centerRow}>
        <VerticalPicker
          values={lengthValues.map(v => (v === 90 ? '90+' : String(v)))}
          index={Math.max(0, selectedLength ? lengthValues.indexOf(selectedLength) : 2)}
          onChange={(i) => handleLengthSelect(lengthValues[i])}
        />
        <Text style={styles.suffix}> {selectedLength === 1 ? 'minute' : 'minutes'}</Text>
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
  spacer: {
    flex: 1,
  },
});

export default TrainLengthScreen;
