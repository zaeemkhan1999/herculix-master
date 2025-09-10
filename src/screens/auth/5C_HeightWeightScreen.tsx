import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';
import { InputCard } from '../../components/onboarding/InputCard';

type UnitSystem = 'metric' | 'imperial';

const HeightWeightScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('metric');
  
  // Metric values
  const [heightCm, setHeightCm] = useState(onboardingData.height?.toString() || '170');
  const [weightKg, setWeightKg] = useState(onboardingData.weight?.toString() || '70');
  
  // Imperial values  
  const [heightFeet, setHeightFeet] = useState('5');
  const [heightInches, setHeightInches] = useState('7');
  const [weightLbs, setWeightLbs] = useState('154');

  // Convert between units when switching
  useEffect(() => {
    if (unitSystem === 'imperial' && heightCm && weightKg) {
      // Convert cm to feet/inches
      const totalInches = parseFloat(heightCm) / 2.54;
      const feet = Math.floor(totalInches / 12);
      const inches = Math.round(totalInches % 12);
      setHeightFeet(feet.toString());
      setHeightInches(inches.toString());
      
      // Convert kg to lbs
      const lbs = Math.round(parseFloat(weightKg) * 2.20462);
      setWeightLbs(lbs.toString());
    } else if (unitSystem === 'metric' && heightFeet && heightInches && weightLbs) {
      // Convert feet/inches to cm
      const totalInches = parseInt(heightFeet) * 12 + parseInt(heightInches);
      const cm = Math.round(totalInches * 2.54);
      setHeightCm(cm.toString());
      
      // Convert lbs to kg
      const kg = Math.round(parseFloat(weightLbs) / 2.20462);
      setWeightKg(kg.toString());
    }
  }, [unitSystem]);

  const handleContinue = () => {
    let finalHeightCm: number;
    let finalWeightKg: number;

    if (unitSystem === 'metric') {
      finalHeightCm = parseFloat(heightCm);
      finalWeightKg = parseFloat(weightKg);
    } else {
      // Convert imperial to metric for storage
      const totalInches = parseInt(heightFeet) * 12 + parseInt(heightInches);
      finalHeightCm = totalInches * 2.54;
      finalWeightKg = parseFloat(weightLbs) / 2.20462;
    }

    // Validation (using metric for consistency)
    if (finalHeightCm < 120 || finalHeightCm > 250) {
      Alert.alert('Invalid Height', 'Please enter a valid height.');
      return;
    }

    if (finalWeightKg < 30 || finalWeightKg > 300) {
      Alert.alert('Invalid Weight', 'Please enter a valid weight.');
      return;
    }

    updateOnboardingData({
      height: Math.round(finalHeightCm),
      weight: Math.round(finalWeightKg),
    });

    navigation.navigate('5F_ExperienceLevelScreen');
  };

  const isValid = () => {
    if (unitSystem === 'metric') {
      const h = parseFloat(heightCm);
      const w = parseFloat(weightKg);
      return h >= 120 && h <= 250 && w >= 30 && w <= 300;
    } else {
      const f = parseInt(heightFeet);
      const i = parseInt(heightInches);
      const w = parseFloat(weightLbs);
      return f >= 3 && f <= 8 && i >= 0 && i <= 11 && w >= 66 && w <= 660;
    }
  };

  return (
    <OnboardingLayout
      title="Tell us about yourself"
      subtitle="This helps us calculate your BMI and create personalized recommendations."
      currentStep={3}
      totalSteps={10}
      onBack={() => navigation.goBack()}
    >
      <View style={styles.contentContainer}>
        {/* Unit Toggle */}
        <View style={styles.unitToggleContainer}>
          <Text style={styles.unitToggleLabel}>Units</Text>
          <View style={styles.unitToggle}>
            <TouchableOpacity
              style={[styles.unitButton, unitSystem === 'metric' && styles.unitButtonActive]}
              onPress={() => setUnitSystem('metric')}
              activeOpacity={0.7}
            >
              <Text style={[styles.unitButtonText, unitSystem === 'metric' && styles.unitButtonTextActive]}>
                🇪🇺 Metric
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.unitButton, unitSystem === 'imperial' && styles.unitButtonActive]}
              onPress={() => setUnitSystem('imperial')}
              activeOpacity={0.7}
            >
              <Text style={[styles.unitButtonText, unitSystem === 'imperial' && styles.unitButtonTextActive]}>
                🇺🇸 Imperial
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Input Fields */}
        <View style={styles.inputsContainer}>
          {unitSystem === 'metric' ? (
            <>
              <InputCard
                title="Height"
                value={heightCm}
                onChangeText={setHeightCm}
                placeholder="170"
                unit="cm"
                emoji="📏"
                keyboardType="numeric"
                maxLength={3}
              />

              <InputCard
                title="Weight"
                value={weightKg}
                onChangeText={setWeightKg}
                placeholder="70"
                unit="kg"
                emoji="⚖️"
                keyboardType="numeric"
                maxLength={3}
              />
            </>
          ) : (
            <>
              {/* Height in feet and inches - simplified */}
              <View style={styles.heightContainer}>
                <View style={styles.heightHeader}>
                  <Text style={styles.emoji}>📏</Text>
                  <Text style={styles.heightLabel}>Height</Text>
                </View>
                <View style={styles.heightInputs}>
                  <View style={styles.heightInput}>
                    <Text style={styles.heightValue}>{heightFeet}</Text>
                    <Text style={styles.heightUnit}>ft</Text>
                    <View style={styles.heightButtons}>
                      <TouchableOpacity 
                        style={styles.heightButton}
                        onPress={() => {
                          const val = Math.max(3, parseInt(heightFeet) - 1);
                          setHeightFeet(val.toString());
                        }}
                      >
                        <Text style={styles.heightButtonText}>−</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.heightButton}
                        onPress={() => {
                          const val = Math.min(8, parseInt(heightFeet) + 1);
                          setHeightFeet(val.toString());
                        }}
                      >
                        <Text style={styles.heightButtonText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <View style={styles.heightInput}>
                    <Text style={styles.heightValue}>{heightInches}</Text>
                    <Text style={styles.heightUnit}>in</Text>
                    <View style={styles.heightButtons}>
                      <TouchableOpacity 
                        style={styles.heightButton}
                        onPress={() => {
                          const val = Math.max(0, parseInt(heightInches) - 1);
                          setHeightInches(val.toString());
                        }}
                      >
                        <Text style={styles.heightButtonText}>−</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.heightButton}
                        onPress={() => {
                          const val = Math.min(11, parseInt(heightInches) + 1);
                          setHeightInches(val.toString());
                        }}
                      >
                        <Text style={styles.heightButtonText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>

              <InputCard
                title="Weight"
                value={weightLbs}
                onChangeText={setWeightLbs}
                placeholder="154"
                unit="lbs"
                emoji="⚖️"
                keyboardType="numeric"
                maxLength={3}
              />
            </>
          )}
        </View>
      </View>

      <View style={styles.spacer} />

      <ContinueButton
        onPress={handleContinue}
        disabled={!isValid()}
      />
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    paddingTop: 8,
  },
  unitToggleContainer: {
    marginBottom: 32,
  },
  unitToggleLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 12,
  },
  unitToggle: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    padding: 4,
    marginHorizontal: 40,
  },
  unitButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  unitButtonActive: {
    backgroundColor: '#000000',
  },
  unitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  unitButtonTextActive: {
    color: '#FFFFFF',
  },
  inputsContainer: {
    marginBottom: 16,
  },
  heightContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    padding: 20,
  },
  heightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  heightLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    marginLeft: 12,
  },
  emoji: {
    fontSize: 28,
  },
  heightInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  heightInput: {
    flex: 1,
    alignItems: 'center',
  },
  heightValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
  },
  heightUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
  },
  heightButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  heightButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  heightButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  spacer: {
    flex: 1,
  },
});

export default HeightWeightScreen;