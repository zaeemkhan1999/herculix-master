import React from 'react';
import {
  View,
  ViewProps,
  StyleSheet,
  TouchableOpacity,
  TouchableOpacityProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';

interface HCardProps extends ViewProps {
  variant?: 'elevated' | 'outlined' | 'gradient' | 'glass';
  padding?: 'none' | 'small' | 'medium' | 'large';
  margin?: 'none' | 'small' | 'medium' | 'large';
  gradientColors?: string[];
  onPress?: TouchableOpacityProps['onPress'];
  disabled?: boolean;
}

export const HCard: React.FC<HCardProps> = ({
  variant = 'elevated',
  padding = 'medium',
  margin = 'medium',
  gradientColors = Theme.colors.gradients.primary,
  onPress,
  disabled,
  style,
  children,
  ...props
}) => {
  const cardStyle = [
    styles.base,
    styles[variant],
    styles[`padding_${padding}`],
    styles[`margin_${margin}`],
    style,
  ];

  const content = variant === 'gradient' ? (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[cardStyle, styles.gradientCard]}
      {...props}
    >
      {children}
    </LinearGradient>
  ) : variant === 'glass' ? (
    <View style={[cardStyle, styles.glassCard]} {...props}>
      <View style={styles.glassBackground} />
      <View style={styles.glassContent}>{children}</View>
    </View>
  ) : (
    <View style={cardStyle} {...props}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        disabled={disabled}
        onPress={onPress}
        style={styles.touchable}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  base: {
    borderRadius: Theme.radius.card.medium,
    overflow: 'hidden',
  },
  
  touchable: {
    flex: 1,
  },
  
  // Variants
  elevated: {
    backgroundColor: Theme.colors.card.background,
    ...Theme.shadows.card,
  },
  outlined: {
    backgroundColor: Theme.colors.card.background,
    borderWidth: 1,
    borderColor: Theme.colors.card.border,
  },
  gradient: {
    backgroundColor: 'transparent',
  },
  glass: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...Theme.shadows.card,
  },
  
  gradientCard: {
    padding: 0,
  },
  
  glassCard: {
    position: 'relative',
  },
  
  glassBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)',
  },
  
  glassContent: {
    flex: 1,
  },
  
  // Padding
  padding_none: {
    padding: 0,
  },
  padding_small: {
    padding: Theme.spacing.sm,
  },
  padding_medium: {
    padding: Theme.spacing.md,
  },
  padding_large: {
    padding: Theme.spacing.lg,
  },
  
  // Margin
  margin_none: {
    margin: 0,
  },
  margin_small: {
    marginBottom: Theme.spacing.xs,
  },
  margin_medium: {
    marginBottom: Theme.spacing.sm,
  },
  margin_large: {
    marginBottom: Theme.spacing.md,
  },
});

export default HCard;