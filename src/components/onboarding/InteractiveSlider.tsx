import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Animated, StyleSheet, Dimensions } from 'react-native';
import { PanGestureHandler, PanGestureHandlerGestureEvent } from 'react-native-gesture-handler';

interface InteractiveSliderProps {
  label: string;
  values: (string | number)[];
  selectedIndex: number;
  onValueChange: (index: number, value: string | number) => void;
  width?: number;
}

const { width: screenWidth } = Dimensions.get('window');

export const InteractiveSlider: React.FC<InteractiveSliderProps> = ({
  label,
  values,
  selectedIndex,
  onValueChange,
  width = screenWidth - 48,
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [currentIndex, setCurrentIndex] = useState(selectedIndex);
  
  const itemWidth = width / 5; // Show 5 items at once
  const centerOffset = (width - itemWidth) / 2;

  useEffect(() => {
    const targetPosition = -currentIndex * itemWidth + centerOffset;
    Animated.spring(translateX, {
      toValue: targetPosition,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  }, [currentIndex, itemWidth, centerOffset]);

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: PanGestureHandlerGestureEvent) => {
    if (event.nativeEvent.state === 5) { // END state
      const { translationX } = event.nativeEvent;
      const newIndex = Math.max(0, Math.min(values.length - 1, 
        Math.round(currentIndex - translationX / itemWidth)
      ));
      
      setCurrentIndex(newIndex);
      onValueChange(newIndex, values[newIndex]);
      
      // Reset translation
      translateX.setOffset(translateX._value);
      translateX.setValue(0);
    }
  };

  const renderItem = (item: string | number, index: number) => {
    const isSelected = index === currentIndex;
    const distance = Math.abs(index - currentIndex);
    const opacity = distance === 0 ? 1 : distance === 1 ? 0.6 : 0.3;
    const scale = distance === 0 ? 1.2 : distance === 1 ? 1 : 0.8;

    return (
      <Animated.View
        key={index}
        style={[
          styles.item,
          {
            width: itemWidth,
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <Text style={[styles.itemText, isSelected && styles.selectedItemText]}>
          {item}
        </Text>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.sliderContainer, { width }]}>
        <View style={styles.centerLine} />
        <PanGestureHandler
          onGestureEvent={onGestureEvent}
          onHandlerStateChange={onHandlerStateChange}
        >
          <Animated.View
            style={[
              styles.itemsContainer,
              {
                transform: [{ translateX }],
                width: values.length * itemWidth,
              },
            ]}
          >
            {values.map((item, index) => renderItem(item, index))}
          </Animated.View>
        </PanGestureHandler>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'center',
    marginBottom: 16,
  },
  sliderContainer: {
    height: 80,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#F8F9FA',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  centerLine: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 2,
    height: 40,
    backgroundColor: '#000000',
    marginLeft: -1,
    marginTop: -20,
    borderRadius: 1,
    zIndex: 10,
  },
  itemsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: '100%',
  },
  item: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  itemText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
  },
  selectedItemText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000000',
  },
});
