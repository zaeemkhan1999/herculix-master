import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';

const SliderSelect = ({ 
  value, 
  onValueChange, 
  minimumValue = 0, 
  maximumValue = 10, 
  step = 1,
  style,
  title,
  showValue = true,
  showLabels = true,
  minimumLabel = 'Low',
  maximumLabel = 'High',
  formatValue = (val) => val.toString(),
  trackStyle,
  thumbStyle,
  disabled = false
}) => {
  return (
    <View style={[styles.container, style]}>
      <LinearGradient
        colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']}
        style={styles.sliderContainer}
      >
        {title && (
          <Text style={styles.title}>{title}</Text>
        )}
        
        {showLabels && (
          <View style={styles.labelsContainer}>
            <Text style={styles.label}>{minimumLabel}</Text>
            {showValue && (
              <Text style={styles.valueText}>
                {formatValue(value)}
              </Text>
            )}
            <Text style={styles.label}>{maximumLabel}</Text>
          </View>
        )}
        
        <View style={styles.sliderWrapper}>
          <Slider
            style={[styles.slider, trackStyle]}
            value={value}
            onValueChange={onValueChange}
            minimumValue={minimumValue}
            maximumValue={maximumValue}
            step={step}
            minimumTrackTintColor="#FF6B35"
            maximumTrackTintColor="rgba(255, 255, 255, 0.2)"
            thumbStyle={[
              styles.thumb,
              thumbStyle,
              disabled && styles.disabledThumb
            ]}
            trackStyle={styles.track}
            disabled={disabled}
          />
        </View>
        
        {!showLabels && showValue && (
          <View style={styles.valueContainer}>
            <Text style={styles.valueText}>
              {formatValue(value)}
            </Text>
          </View>
        )}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  sliderContainer: {
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  labelsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  label: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '500',
  },
  valueText: {
    color: '#FF6B35',
    fontSize: 18,
    fontWeight: 'bold',
  },
  sliderWrapper: {
    paddingHorizontal: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  track: {
    height: 6,
    borderRadius: 3,
  },
  thumb: {
    width: 24,
    height: 24,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  disabledThumb: {
    backgroundColor: '#666666',
  },
  valueContainer: {
    alignItems: 'center',
    marginTop: 16,
  },
});

export default SliderSelect; 