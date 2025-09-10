import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  View,
  TouchableOpacityProps,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';

interface HButtonProps extends TouchableOpacityProps {
  variant?: 'primary' | 'secondary' | 'text' | 'gradient' | 'outline' | 'outlined';
  size?: 'small' | 'medium' | 'large';
  title: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  gradientColors?: string[];
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const HButton: React.FC<HButtonProps> = ({
  variant = 'primary',
  size = 'medium',
  title,
  leftIcon,
  rightIcon,
  loading = false,
  fullWidth = false,
  gradientColors = Theme.colors.gradients.primary,
  style,
  textStyle,
  disabled,
  ...props
}) => {
  const isDisabled = disabled || loading;

  const buttonStyle = [
    styles.base,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    isDisabled && styles.disabled,
    style,
  ];

  const textColorStyle = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`],
    isDisabled && styles.disabledText,
    textStyle,
  ];

  const content = (
    <>
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'gradient' ? Theme.colors.text.inverse : Theme.colors.primary[500]}
        />
      ) : (
        <>
          {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
          <Text style={textColorStyle}>{title}</Text>
          {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
        </>
      )}
    </>
  );

  if (variant === 'gradient' && !isDisabled) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        disabled={isDisabled}
        style={[fullWidth && styles.fullWidth]}
        {...props}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[buttonStyle, styles.gradientButton]}
        >
          {content}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      disabled={isDisabled}
      style={buttonStyle}
      {...props}
    >
      {content}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Theme.radius.button.medium,
    ...Theme.shadows.button,
  },
  
  // Variants
  primary: {
    backgroundColor: Theme.colors.button.primary,
    borderWidth: 1,
    borderColor: Theme.colors.button.primary,
  },
  secondary: {
    backgroundColor: Theme.colors.button.secondary,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
  },
  text: {
    backgroundColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  gradient: {
    backgroundColor: 'transparent',
  },
  gradientButton: {
    overflow: 'hidden',
  },
  
  // Sizes
  small: {
    paddingHorizontal: Theme.spacing.xs,
    paddingVertical: Theme.spacing.xs / 2,
    minHeight: 36,
    borderRadius: Theme.radius.button.small,
  },
  medium: {
    paddingHorizontal: Theme.spacing.button.paddingHorizontal,
    paddingVertical: Theme.spacing.button.paddingVertical,
    minHeight: Theme.spacing.button.minHeight,
    borderRadius: Theme.radius.button.medium,
  },
  large: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    minHeight: 56,
    borderRadius: Theme.radius.button.large,
  },
  
  // States
  disabled: {
    backgroundColor: Theme.colors.button.disabled,
    shadowOpacity: 0,
    elevation: 0,
    borderColor: Theme.colors.neutral[300],
  },
  fullWidth: {
    width: '100%',
  },
  
  // Text styles
  buttonText: {
    textAlign: 'center',
  },
  primaryText: {
    color: Theme.colors.text.inverse,
    ...Theme.typography.button.medium,
  },
  secondaryText: {
    color: Theme.colors.text.primary,
    ...Theme.typography.button.medium,
  },
  textText: {
    color: Theme.colors.primary[500],
    ...Theme.typography.button.medium,
  },
  gradientText: {
    color: Theme.colors.text.inverse,
    ...Theme.typography.button.medium,
  },
  
  // Text sizes
  smallText: {
    ...Theme.typography.button.small,
  },
  mediumText: {
    ...Theme.typography.button.medium,
  },
  largeText: {
    ...Theme.typography.button.large,
  },
  
  disabledText: {
    color: Theme.colors.text.disabled,
  },
  
  // Icons
  iconLeft: {
    marginRight: Theme.spacing.xs,
  },
  iconRight: {
    marginLeft: Theme.spacing.xs,
  },
});

export default HButton;