import React, { useRef } from 'react';
import { View, Text, StyleSheet, PanResponder, Animated } from 'react-native';

interface SwipeSliderProps {
  label: string;
  values: (string | number)[];
  selectedIndex: number;
  onValueChange: (index: number, value: string | number) => void;
}

export const SwipeSlider: React.FC<SwipeSliderProps> = ({
  label,
  values,
  selectedIndex,
  onValueChange,
}) => {
  const pan = useRef(new Animated.Value(0)).current;

  const itemWidth = 80; // Width of each item
  const centerOffset = 150 - itemWidth / 2; // Center the selected item
  
  // Calculate the position based on selected index
  const targetPosition = -selectedIndex * itemWidth + centerOffset;
  
  // Update animation when selectedIndex changes
  React.useEffect(() => {
    Animated.spring(pan, {
      toValue: targetPosition,
      useNativeDriver: false,
      tension: 100,
      friction: 8,
    }).start();
  }, [selectedIndex, targetPosition]);

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) => {
      return Math.abs(gestureState.dx) > 10;
    },
    onPanResponderGrant: () => {
      pan.setOffset(pan._value);
    },
    onPanResponderMove: Animated.event([null, { dx: pan }], {
      useNativeDriver: false,
    }),
    onPanResponderRelease: (_, gestureState) => {
      pan.flattenOffset();
      
      // Calculate which item we're closest to
      const currentTranslate = pan._value;
      const adjustedTranslate = currentTranslate - centerOffset;
      const closestIndex = Math.round(-adjustedTranslate / itemWidth);
      
      // Clamp to valid range
      const newIndex = Math.max(0, Math.min(values.length - 1, closestIndex));
      
      if (newIndex !== selectedIndex) {
        onValueChange(newIndex, values[newIndex]);
      }
      
      // Reset pan value
      pan.setValue(0);
    },
  });

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      
      <View style={styles.sliderContainer} {...panResponder.panHandlers}>
        {/* Center indicator line */}
        <View style={styles.centerIndicator} />
        
        {/* Values Display */}
        <Animated.View 
          style={[
            styles.valuesContainer,
            {
              transform: [{ translateX: pan }],
            },
          ]}
        >
          {values.map((value, index) => (
            <View key={index} style={styles.valueItem}>
              <Text style={[
                styles.valueText,
                index === selectedIndex && styles.selectedValueText
              ]}>
                {value}
              </Text>
            </View>
          ))}
        </Animated.View>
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
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    paddingVertical: 12,
    paddingHorizontal: 16,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  centerIndicator: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    marginLeft: -1,
    zIndex: 10,
  },
  valuesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 150, // Padding to center the first/last items
  },
  valueItem: {
    width: 80, // Fixed width for each item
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
});
