import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';

interface SimpleSliderProps {
  label: string;
  values: (string | number)[];
  selectedIndex: number;
  onValueChange: (index: number, value: string | number) => void;
}

export const SimpleSlider: React.FC<SimpleSliderProps> = ({
  label,
  values,
  selectedIndex,
  onValueChange,
}) => {
  const scrollToIndex = (direction: 'left' | 'right') => {
    let newIndex = selectedIndex;
    
    if (direction === 'left' && selectedIndex > 0) {
      newIndex = selectedIndex - 1;
    } else if (direction === 'right' && selectedIndex < values.length - 1) {
      newIndex = selectedIndex + 1;
    }
    
    if (newIndex !== selectedIndex) {
      onValueChange(newIndex, values[newIndex]);
    }
  };

  // Show 3 values: previous, current, next
  const getVisibleValues = () => {
    const visible = [];
    for (let i = selectedIndex - 1; i <= selectedIndex + 1; i++) {
      if (i >= 0 && i < values.length) {
        visible.push({ index: i, value: values[i], isSelected: i === selectedIndex });
      } else {
        visible.push({ index: i, value: '', isSelected: false });
      }
    }
    return visible;
  };

  const visibleValues = getVisibleValues();

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      
      <View style={styles.sliderContainer}>
        {/* Left Arrow */}
        <TouchableOpacity
          style={[styles.arrowButton, selectedIndex === 0 && styles.arrowDisabled]}
          onPress={() => scrollToIndex('left')}
          disabled={selectedIndex === 0}
          activeOpacity={0.6}
        >
          <Text style={[styles.arrow, selectedIndex === 0 && styles.arrowDisabledText]}>←</Text>
        </TouchableOpacity>

        {/* Values Display */}
        <View style={styles.valuesContainer}>
          {visibleValues.map((item, index) => (
            <View key={index} style={styles.valueItem}>
              {item.value && (
                <Text style={[
                  styles.valueText,
                  item.isSelected && styles.selectedValueText
                ]}>
                  {item.value}
                </Text>
              )}
            </View>
          ))}
        </View>

        {/* Right Arrow */}
        <TouchableOpacity
          style={[styles.arrowButton, selectedIndex === values.length - 1 && styles.arrowDisabled]}
          onPress={() => scrollToIndex('right')}
          disabled={selectedIndex === values.length - 1}
          activeOpacity={0.6}
        >
          <Text style={[styles.arrow, selectedIndex === values.length - 1 && styles.arrowDisabledText]}>→</Text>
        </TouchableOpacity>
      </View>

      {/* Current Selection Indicator */}
      <View style={styles.indicatorContainer}>
        <View style={styles.indicator} />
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
    paddingHorizontal: 10,
    height: 64,
  },
  arrowButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  arrowDisabled: {
    backgroundColor: '#F3F4F6',
    shadowOpacity: 0,
    elevation: 0,
  },
  valuesContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  valueItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
    textAlign: 'center',
  },
  selectedValueText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
  },
  indicatorContainer: {
    alignItems: 'center',
    marginTop: 6,
  },
  indicator: {
    width: 32,
    height: 3,
    backgroundColor: '#000000',
    borderRadius: 1.5,
  },
  arrow: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  arrowDisabledText: {
    color: '#D1D5DB',
  },
});
