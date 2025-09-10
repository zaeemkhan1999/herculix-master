import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ViewStyle, Animated } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { Theme } from '../../theme';

interface HProgressRingProps {
  progress: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  showPercentage?: boolean;
  animated?: boolean;
  duration?: number;
  style?: ViewStyle;
  label?: string;
  sublabel?: string;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const HProgressRing: React.FC<HProgressRingProps> = ({
  progress,
  size = 120,
  strokeWidth = 12,
  color = Theme.colors.primary[500],
  backgroundColor = Theme.colors.neutral[200],
  showPercentage = true,
  animated = true,
  duration = 1000,
  style,
  label,
  sublabel,
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const progressValue = Math.min(100, Math.max(0, progress));
  
  useEffect(() => {
    if (animated) {
      Animated.timing(animatedValue, {
        toValue: progressValue,
        duration,
        useNativeDriver: true,
      }).start();
    } else {
      animatedValue.setValue(progressValue);
    }
  }, [progressValue, animated, duration]);

  const strokeDashoffset = animatedValue.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      <Svg width={size} height={size} style={styles.svg}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          {/* Background Circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={backgroundColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress Circle */}
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </G>
      </Svg>
      
      <View style={styles.labelContainer}>
        {showPercentage && !label && (
          <Text style={styles.percentage}>{Math.round(progressValue)}%</Text>
        )}
        {label && (
          <Text style={styles.label}>{label}</Text>
        )}
        {sublabel && (
          <Text style={styles.sublabel}>{sublabel}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  labelContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentage: {
    ...Theme.typography.heading.h3,
    color: Theme.colors.text.primary,
  },
  label: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    textAlign: 'center',
  },
  sublabel: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
    textAlign: 'center',
  },
});

export default HProgressRing;