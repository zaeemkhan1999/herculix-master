import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated, Easing } from 'react-native';

interface AppleStyleCardProps {
  title: string;
  description?: string;
  emoji: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
}

export const AppleStyleCard: React.FC<AppleStyleCardProps> = ({
  title,
  description,
  emoji,
  selected,
  onPress,
  testID,
}) => {
  const scale = React.useRef(new Animated.Value(1)).current;
  const checkScale = React.useRef(new Animated.Value(selected ? 1 : 0)).current;

  React.useEffect(() => {
    Animated.timing(checkScale, {
      toValue: selected ? 1 : 0,
      duration: 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [selected, checkScale]);

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      friction: 7,
      tension: 200,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 7,
      tension: 200,
    }).start();
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        selected && styles.selectedContainer,
      ]}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      activeOpacity={0.7}
      testID={testID}
    >
      <Animated.View style={[styles.content, { transform: [{ scale }] }]}>
        <View style={[styles.iconContainer, selected && styles.selectedIconContainer]}>
          <Text style={styles.emoji}>{emoji}</Text>
        </View>
        
        <View style={styles.textContainer}>
          <Text style={[styles.title, selected && styles.selectedTitle]}>{title}</Text>
          {description && (
            <Text style={[styles.description, selected && styles.selectedDescription]}>
              {description}
            </Text>
          )}
        </View>
        
        <Animated.View style={[
          styles.checkContainer,
          selected && styles.checkSelected,
          { transform: [{ scale: checkScale }], opacity: checkScale }
        ]}>
          <Text style={styles.checkmark}>✓</Text>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8F9FA',
    borderRadius: 24, // More rounded
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#E5E5EA',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  selectedContainer: {
    backgroundColor: '#000000', // Black for selection
    borderColor: '#000000',
    shadowOpacity: 0.15,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20, // Pill-style
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  selectedIconContainer: {
    backgroundColor: '#FFFFFF',
  },
  emoji: {
    fontSize: 18,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700', // Bolder
    color: '#000000',
    marginBottom: 2,
  },
  selectedTitle: {
    color: '#FFFFFF',
  },
  description: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    fontWeight: '400',
  },
  selectedDescription: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  checkContainer: {
    width: 24, // Slightly smaller
    height: 24,
    borderRadius: 12, // Perfect pill
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  checkmark: {
    fontSize: 12,
    fontWeight: '900',
    color: '#000000',
  },
});
