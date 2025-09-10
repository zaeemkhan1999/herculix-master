import React from 'react';
import { View, Text, StyleSheet, PanResponder, Animated, Dimensions } from 'react-native';

interface FrequencySliderProps {
  value: number; // 1..7 (7 = 6+)
  onChange: (v: number) => void;
}

const { width } = Dimensions.get('window');

export const FrequencySlider: React.FC<FrequencySliderProps> = ({ value, onChange }) => {
  const pagePadding = 24;
  const trackWidth = width - pagePadding * 2; // equal spacing
  const min = 1;
  const max = 7;
  const knobSize = 36;

  const pos = React.useRef(new Animated.Value(0)).current;

  const positionForValue = (v: number) => ((v - min) / (max - min)) * (trackWidth - knobSize) + knobSize / 2;
  const valueForPosition = (p: number) => {
    const clamped = Math.max(knobSize / 2, Math.min(trackWidth - knobSize / 2, p));
    const ratio = (clamped - knobSize / 2) / (trackWidth - knobSize);
    return Math.round(ratio * (max - min) + min);
  };

  React.useEffect(() => {
    Animated.spring(pos, { toValue: positionForValue(value), useNativeDriver: false }).start();
  }, [value]);

  const pan = React.useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {},
      onPanResponderMove: Animated.event([null, { moveX: pos }], { useNativeDriver: false }),
      onPanResponderRelease: (_, gesture) => {
        const newVal = valueForPosition(gesture.moveX - pagePadding); // account for page padding
        onChange(newVal);
      },
    })
  ).current;

  const labels = ['1','2','3','4','5','6','7'];

  return (
    <View style={[styles.container, { width: trackWidth }]}> 
      <View style={styles.track} />
      {/* Ticks */}
      <View style={styles.ticksRow}>
        {Array.from({ length: max - min + 1 }, (_, i) => i + 1).map((v, i) => (
          <View key={v} style={[styles.tick, { left: positionForValue(v) - 1 }]} />
        ))}
      </View>
      {/* Labels */}
      <View style={styles.labelsRow}>
        {labels.map((l, i) => (
          <Text key={i} style={[styles.label, { left: positionForValue(i + 1) - 6 }]}>{l}</Text>
        ))}
      </View>

      {/* Knob */}
      <Animated.View
        {...pan.panHandlers}
        style={[styles.knob, { width: knobSize, height: knobSize, transform: [{ translateX: Animated.subtract(pos, knobSize / 2) }] }]}
      >
        <View style={styles.knobInner} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    marginHorizontal: 24,
    marginVertical: 24,
  },
  track: {
    height: 10,
    backgroundColor: '#000000',
    borderRadius: 5,
  },
  ticksRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 10,
    justifyContent: 'center',
  },
  tick: {
    position: 'absolute',
    width: 2,
    height: 10,
    backgroundColor: '#FFFFFF',
    opacity: 0.2,
    borderRadius: 1,
  },
  labelsRow: {
    position: 'absolute',
    top: 26,
    left: 0,
    right: 0,
  },
  label: {
    position: 'absolute',
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  knob: {
    position: 'absolute',
    top: -13,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 6,
    borderColor: '#000000',
  },
  knobInner: {
    flex: 1,
    margin: 4,
    borderRadius: 10,
    backgroundColor: '#F4F4F5',
  },
});

export default FrequencySlider;


