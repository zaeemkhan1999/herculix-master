import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { OnboardingLayout } from '../../components/onboarding/OnboardingLayout';
import { ContinueButton } from '../../components/onboarding/ContinueButton';
import { SimpleValueSlider } from '../../components/onboarding/SimpleValueSlider';

const BirthdateScreen = ({ navigation }: any) => {
  const { updateOnboardingData, onboardingData } = useOnboarding();
  
  // Initialize from existing data or defaults
  const initialDate = onboardingData.date_of_birth ? new Date(onboardingData.date_of_birth) : new Date(2000, 0, 1);
  
  const [selectedDay, setSelectedDay] = useState(initialDate.getDate());
  const [selectedMonth, setSelectedMonth] = useState(initialDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(initialDate.getFullYear());

  // Generate arrays for sliders
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 83 }, (_, i) => currentYear - i); // 83 years back (18-100 age range)

  // Calculate age
  const calculateAge = (day: number, month: number, year: number) => {
    const today = new Date();
    const birthDate = new Date(year, month, day);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  };

  const age = calculateAge(selectedDay, selectedMonth, selectedYear);
  const isValidAge = age >= 13 && age <= 100;

  // Update onboarding data when values change
  useEffect(() => {
    const birthDate = new Date(selectedYear, selectedMonth, selectedDay);
    updateOnboardingData({ date_of_birth: birthDate.toISOString() });
  }, [selectedDay, selectedMonth, selectedYear]); // Removed updateOnboardingData to prevent loops

  const handleContinue = () => {
    if (isValidAge) {
      navigation.navigate('5C_HeightWeightScreen');
    }
  };

  // Get current indices for sliders
  const dayIndex = days.indexOf(selectedDay);
  const monthIndex = selectedMonth;
  const yearIndex = years.indexOf(selectedYear);

  return (
          <OnboardingLayout
        title="When were you born?"
        subtitle="Select your birthdate using the sliders below."
        currentStep={2}
        totalSteps={10}
        onBack={() => navigation.goBack()}
      >
      <View style={styles.contentContainer}>
        {/* Compact Date Display */}
        <Text style={styles.selectedDateText}>
          {months[selectedMonth]} {selectedDay}, {selectedYear} • Age: {age}
        </Text>

        {/* Interactive Sliders */}
        <View style={styles.slidersContainer}>
          <SimpleValueSlider
            label="Day"
            values={days}
            selectedIndex={dayIndex}
            onValueChange={(index, value) => setSelectedDay(value as number)}
          />

          <SimpleValueSlider
            label="Month"
            values={months}
            selectedIndex={monthIndex}
            onValueChange={(index, value) => setSelectedMonth(index)}
          />

          <SimpleValueSlider
            label="Year"
            values={years}
            selectedIndex={yearIndex}
            onValueChange={(index, value) => setSelectedYear(value as number)}
          />
        </View>



        {!isValidAge && (
          <View style={styles.warningContainer}>
            <Text style={styles.warningText}>
              Please enter a valid age between 13 and 100 years old.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.spacer} />

      <ContinueButton
        onPress={handleContinue}
        disabled={!isValidAge}
      />
    </OnboardingLayout>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    flex: 1,
    paddingTop: 8,
  },
  selectedDateText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  slidersContainer: {
    marginBottom: 16,
  },
  warningContainer: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  warningText: {
    fontSize: 13,
    color: '#92400E',
    textAlign: 'center',
    fontWeight: '500',
  },
  spacer: {
    flex: 1,
  },
});

export default BirthdateScreen;
