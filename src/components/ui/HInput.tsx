import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';
import DesignSystem from '../../theme/designSystem';

interface HInputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap | React.ReactElement;
  rightIcon?: keyof typeof Ionicons.glyphMap | React.ReactElement;
  onRightIconPress?: () => void;
  variant?: 'default' | 'filled' | 'outlined';
  size?: 'small' | 'medium' | 'large';
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  helpText?: string;
  required?: boolean;
}

export const HInput: React.FC<HInputProps> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  variant = 'default',
  size = 'medium',
  containerStyle,
  inputStyle,
  labelStyle,
  helpText,
  required = false,
  secureTextEntry,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(!secureTextEntry);

  const handleFocus = () => {
    setIsFocused(true);
    props.onFocus?.({} as any);
  };

  const handleBlur = () => {
    setIsFocused(false);
    props.onBlur?.({} as any);
  };

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  const getInputContainerStyle = () => {
    const baseStyle = [styles.inputContainer, styles[variant], styles[size]];
    
    if (isFocused) {
      baseStyle.push(styles.focused);
    }
    
    if (error) {
      baseStyle.push(styles.error);
    }
    
    if (props.editable === false) {
      baseStyle.push(styles.disabled);
    }
    
    return baseStyle;
  };

  const actualRightIcon = secureTextEntry 
    ? (isPasswordVisible ? 'eye-off' : 'eye')
    : rightIcon;

  const handleRightIconPress = secureTextEntry 
    ? togglePasswordVisibility 
    : onRightIconPress;

  return (
    <View style={[styles.container, containerStyle]}>
      {label && (
        <View style={styles.labelContainer}>
          <Text style={[styles.label, labelStyle]}>
            {label}
            {required && <Text style={styles.required}> *</Text>}
          </Text>
        </View>
      )}
      
      <View style={getInputContainerStyle()}>
        {leftIcon && (
          <View style={styles.leftIconContainer}>
            <Ionicons 
              name={leftIcon} 
              size={20} 
              color={isFocused ? Theme.colors.primary[500] : Theme.colors.text.secondary} 
            />
          </View>
        )}
        
        <TextInput
          style={[styles.input, styles[`${size}Text`], inputStyle]}
          placeholderTextColor={Theme.colors.input.placeholder}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          {...props}
        />
        
        {actualRightIcon && (
          <TouchableOpacity 
            style={styles.rightIconContainer}
            onPress={handleRightIconPress}
            activeOpacity={0.7}
          >
            <Ionicons 
              name={actualRightIcon} 
              size={20} 
              color={isFocused ? Theme.colors.primary[500] : Theme.colors.text.secondary} 
            />
          </TouchableOpacity>
        )}
      </View>
      
      {(error || helpText) && (
        <View style={styles.messageContainer}>
          {error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : helpText ? (
            <Text style={styles.helpText}>{helpText}</Text>
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: DesignSystem.spacing.sm,
  },
  
  labelContainer: {
    marginBottom: DesignSystem.spacing.xs,
  },
  
  label: {
    ...DesignSystem.text.body,
    fontWeight: '600',
    marginBottom: DesignSystem.spacing.xs,
  },
  
  required: {
    color: Theme.colors.accent.error,
  },
  
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  
  // Variants
  default: {
    backgroundColor: Theme.colors.input.background,
    borderColor: Theme.colors.input.border,
  },
  
  filled: {
    backgroundColor: Theme.colors.neutral[100],
    borderColor: Theme.colors.neutral[100],
  },
  
  outlined: {
    backgroundColor: 'transparent',
    borderColor: Theme.colors.input.border,
    borderWidth: 2,
  },
  
  // Sizes
  small: {
    minHeight: 40,
    paddingHorizontal: DesignSystem.spacing.sm,
  },
  
  medium: {
    minHeight: 48,
    paddingHorizontal: DesignSystem.spacing.md,
  },
  
  large: {
    minHeight: 56,
    paddingHorizontal: DesignSystem.spacing.lg,
  },
  
  // States
  focused: {
    borderColor: Theme.colors.input.borderFocused,
    ...DesignSystem.shadows.small,
  },
  
  error: {
    borderColor: Theme.colors.input.error,
  },
  
  disabled: {
    backgroundColor: Theme.colors.neutral[100],
    borderColor: Theme.colors.neutral[200],
    opacity: 0.6,
  },
  
  input: {
    flex: 1,
    ...DesignSystem.text.body,
    color: Theme.colors.text.primary,
  },
  
  // Text sizes
  smallText: {
    ...Theme.typography.body.small,
  },
  
  mediumText: {
    ...Theme.typography.body.medium,
  },
  
  largeText: {
    ...Theme.typography.body.large,
  },
  
  leftIconContainer: {
    marginRight: DesignSystem.spacing.sm,
  },
  
  rightIconContainer: {
    marginLeft: DesignSystem.spacing.sm,
    padding: DesignSystem.spacing.xs,
  },
  
  messageContainer: {
    marginTop: DesignSystem.spacing.xs,
  },
  
  errorText: {
    ...Theme.typography.caption.small,
    color: Theme.colors.accent.error,
  },
  
  helpText: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
  },
});

export default HInput;