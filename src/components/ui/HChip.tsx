import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Theme } from '../../theme';

interface HChipProps {
  label: string;
  variant?: 'filled' | 'outlined' | 'secondary';
  color?: 'primary' | 'success' | 'warning' | 'error' | 'neutral';
  size?: 'small' | 'medium';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onPress?: () => void;
  onClose?: () => void;
  selected?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const HChip: React.FC<HChipProps> = ({
  label,
  variant = 'filled',
  color = 'primary',
  size = 'medium',
  leftIcon,
  rightIcon,
  onPress,
  onClose,
  selected = false,
  disabled = false,
  style,
  textStyle,
}) => {
  const chipColors = {
    primary: {
      filled: Theme.colors.primary[500],
      filledText: Theme.colors.text.inverse,
      outlined: Theme.colors.primary[500],
      outlinedText: Theme.colors.primary[500],
      light: Theme.colors.primary[100],
    },
    success: {
      filled: Theme.colors.accent.success,
      filledText: Theme.colors.text.inverse,
      outlined: Theme.colors.accent.success,
      outlinedText: Theme.colors.accent.success,
      light: Theme.colors.accent.successLight,
    },
    warning: {
      filled: Theme.colors.accent.warning,
      filledText: Theme.colors.text.primary,
      outlined: Theme.colors.accent.warning,
      outlinedText: Theme.colors.accent.warning,
      light: Theme.colors.accent.warningLight,
    },
    error: {
      filled: Theme.colors.accent.error,
      filledText: Theme.colors.text.inverse,
      outlined: Theme.colors.accent.error,
      outlinedText: Theme.colors.accent.error,
      light: Theme.colors.accent.errorLight,
    },
    neutral: {
      filled: Theme.colors.neutral[500],
      filledText: Theme.colors.text.inverse,
      outlined: Theme.colors.neutral[500],
      outlinedText: Theme.colors.neutral[700],
      light: Theme.colors.neutral[100],
    },
  };

  const colorScheme = chipColors[color];
  
  const chipStyle = [
    styles.base,
    styles[size],
    variant === 'filled' ? {
      backgroundColor: selected ? colorScheme.filled : colorScheme.light,
    } : {
      backgroundColor: selected ? colorScheme.light : 'transparent',
      borderWidth: 1,
      borderColor: colorScheme.outlined,
    },
    disabled && styles.disabled,
    style,
  ];

  const labelStyle = [
    styles.label,
    styles[`${size}Label`],
    {
      color: variant === 'filled' 
        ? (selected ? colorScheme.filledText : colorScheme.outlinedText)
        : colorScheme.outlinedText,
    },
    disabled && styles.disabledText,
    textStyle,
  ];

  const content = (
    <>
      {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
      <Text style={labelStyle}>{label}</Text>
      {rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
      {onClose && (
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeButton}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.closeIcon, { color: labelStyle[2].color }]}>×</Text>
        </TouchableOpacity>
      )}
    </>
  );

  if (onPress && !disabled) {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={chipStyle}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return <View style={chipStyle}>{content}</View>;
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: Theme.radius.chip.default,
  },
  
  // Sizes
  small: {
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xxs,
    minHeight: 24,
  },
  medium: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
    minHeight: 32,
  },
  
  // Label
  label: {
    textAlign: 'center',
  },
  smallLabel: {
    ...Theme.typography.caption.small,
  },
  mediumLabel: {
    ...Theme.typography.caption.medium,
  },
  
  // States
  disabled: {
    opacity: 0.5,
  },
  disabledText: {
    color: Theme.colors.text.disabled,
  },
  
  // Icons
  iconLeft: {
    marginRight: Theme.spacing.xxs,
  },
  iconRight: {
    marginLeft: Theme.spacing.xxs,
  },
  
  // Close button
  closeButton: {
    marginLeft: Theme.spacing.xs,
  },
  closeIcon: {
    fontSize: 18,
    lineHeight: 18,
    fontWeight: 'bold',
  },
});

export default HChip;