import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface SimpleValueSliderProps {
  label: string;
  values: (string | number)[];
  selectedIndex: number;
  onValueChange: (index: number, value: string | number) => void;
}

export const SimpleValueSlider: React.FC<SimpleValueSliderProps> = ({
  label,
  values,
  selectedIndex,
  onValueChange,
}) => {
  const goLeft = () => {
    if (selectedIndex > 0) {
      const newIndex = selectedIndex - 1;
      onValueChange(newIndex, values[newIndex]);
    }
  };

  const goRight = () => {
    if (selectedIndex < values.length - 1) {
      const newIndex = selectedIndex + 1;
      onValueChange(newIndex, values[newIndex]);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      
      <View style={styles.sliderContainer}>
        {/* Left Button */}
        <TouchableOpacity
          style={[styles.button, selectedIndex === 0 && styles.buttonDisabled]}
          onPress={goLeft}
          disabled={selectedIndex === 0}
          activeOpacity={0.6}
        >
          <Text style={[styles.buttonText, selectedIndex === 0 && styles.buttonTextDisabled]}>
            ←
          </Text>
        </TouchableOpacity>

        {/* Current Value */}
        <View style={styles.valueContainer}>
          <Text style={styles.valueText}>{values[selectedIndex]}</Text>
        </View>

        {/* Right Button */}
        <TouchableOpacity
          style={[styles.button, selectedIndex === values.length - 1 && styles.buttonDisabled]}
          onPress={goRight}
          disabled={selectedIndex === values.length - 1}
          activeOpacity={0.6}
        >
          <Text style={[styles.buttonText, selectedIndex === values.length - 1 && styles.buttonTextDisabled]}>
            →
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 10,
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    paddingVertical: 12,
    paddingHorizontal: 16,
    height: 64,
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  buttonDisabled: {
    backgroundColor: '#F3F4F6',
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  buttonTextDisabled: {
    color: '#D1D5DB',
  },
  valueContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
  },
  valueText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
  },
});

