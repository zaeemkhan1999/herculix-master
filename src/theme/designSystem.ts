import { ViewStyle, TextStyle } from 'react-native';
import { Colors } from './colors';
import { Typography } from './typography';

// Common component styles for consistency
export const DesignSystem = {
  // Screen layouts
  screen: {
    container: {
      flex: 1,
      backgroundColor: Colors.background.primary,
    } as ViewStyle,
    
    paddedContainer: {
      flex: 1,
      backgroundColor: Colors.background.primary,
      paddingHorizontal: 24,
    } as ViewStyle,
    
    centeredContainer: {
      flex: 1,
      backgroundColor: Colors.background.primary,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 24,
    } as ViewStyle,
  },

  // Headers
  header: {
    default: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 24,
      paddingVertical: 16,
      backgroundColor: Colors.background.primary,
      borderBottomWidth: 1,
      borderBottomColor: Colors.neutral[100],
    } as ViewStyle,
    
    title: {
      ...Typography.heading.h3,
      color: Colors.text.primary,
    } as TextStyle,
    
    subtitle: {
      ...Typography.body.medium,
      color: Colors.text.secondary,
      marginTop: 4,
    } as TextStyle,
  },

  // Navigation
  navigation: {
    backButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: Colors.background.secondary,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: Colors.card.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    } as ViewStyle,
  },

  // Progress indicators
  progress: {
    container: {
      alignItems: 'center',
      marginVertical: 16,
    } as ViewStyle,
    
    bar: {
      width: 120,
      height: 6,
      backgroundColor: Colors.neutral[200],
      borderRadius: 3,
      marginBottom: 8,
      overflow: 'hidden',
    } as ViewStyle,
    
    fill: {
      height: '100%',
      backgroundColor: Colors.primary[500],
      borderRadius: 3,
    } as ViewStyle,
    
    text: {
      ...Typography.caption.medium,
      color: Colors.text.secondary,
    } as TextStyle,
  },

  // Cards
  card: {
    default: {
      backgroundColor: Colors.card.background,
      borderRadius: 16,
      padding: 20,
      marginVertical: 8,
      shadowColor: Colors.card.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4,
      borderWidth: 1,
      borderColor: Colors.card.border,
    } as ViewStyle,
    
    interactive: {
      backgroundColor: Colors.card.background,
      borderRadius: 16,
      padding: 20,
      marginVertical: 8,
      shadowColor: Colors.card.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4,
      borderWidth: 2,
      borderColor: Colors.card.border,
    } as ViewStyle,
    
    selected: {
      borderColor: Colors.primary[500],
      backgroundColor: Colors.primary[50],
      shadowColor: Colors.primary[500],
      shadowOpacity: 0.2,
    } as ViewStyle,
    
    title: {
      ...Typography.heading.h5,
      color: Colors.text.primary,
      marginBottom: 8,
    } as TextStyle,
    
    description: {
      ...Typography.body.medium,
      color: Colors.text.secondary,
      lineHeight: 20,
    } as TextStyle,
  },

  // Form elements
  form: {
    section: {
      marginVertical: 24,
    } as ViewStyle,
    
    sectionTitle: {
      ...Typography.heading.h4,
      color: Colors.text.primary,
      textAlign: 'center',
      marginBottom: 12,
    } as TextStyle,
    
    sectionSubtitle: {
      ...Typography.body.medium,
      color: Colors.text.secondary,
      textAlign: 'center',
      lineHeight: 22,
      paddingHorizontal: 20,
      marginBottom: 32,
    } as TextStyle,
  },

  // Buttons
  button: {
    primary: {
      backgroundColor: Colors.primary[500],
      borderRadius: 12,
      paddingVertical: 16,
      paddingHorizontal: 24,
      minHeight: 52,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: Colors.primary[500],
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 6,
    } as ViewStyle,
    
    secondary: {
      backgroundColor: Colors.background.secondary,
      borderRadius: 12,
      paddingVertical: 16,
      paddingHorizontal: 24,
      minHeight: 52,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: Colors.neutral[200],
    } as ViewStyle,
    
    disabled: {
      backgroundColor: Colors.neutral[200],
      shadowOpacity: 0,
      elevation: 0,
    } as ViewStyle,
    
    primaryText: {
      ...Typography.button.medium,
      color: Colors.text.inverse,
    } as TextStyle,
    
    secondaryText: {
      ...Typography.button.medium,
      color: Colors.text.primary,
    } as TextStyle,
    
    disabledText: {
      color: Colors.text.disabled,
    } as TextStyle,
  },

  // Typography styles
  text: {
    heading1: {
      ...Typography.heading.h1,
      color: Colors.text.primary,
    } as TextStyle,
    
    heading2: {
      ...Typography.heading.h2,
      color: Colors.text.primary,
    } as TextStyle,
    
    heading3: {
      ...Typography.heading.h3,
      color: Colors.text.primary,
    } as TextStyle,
    
    body: {
      ...Typography.body.medium,
      color: Colors.text.primary,
    } as TextStyle,
    
    bodySecondary: {
      ...Typography.body.medium,
      color: Colors.text.secondary,
    } as TextStyle,
    
    caption: {
      ...Typography.caption.medium,
      color: Colors.text.secondary,
    } as TextStyle,
    
    link: {
      ...Typography.body.medium,
      color: Colors.text.link,
    } as TextStyle,
  },

  // Spacing
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  // Shadows
  shadows: {
    small: {
      shadowColor: Colors.card.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    } as ViewStyle,
    
    medium: {
      shadowColor: Colors.card.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 4,
    } as ViewStyle,
    
    large: {
      shadowColor: Colors.card.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 8,
    } as ViewStyle,
  },

  // Status indicators
  status: {
    success: {
      backgroundColor: Colors.accent.successLight,
      borderColor: Colors.accent.success,
      borderWidth: 1,
      borderRadius: 8,
      padding: 12,
    } as ViewStyle,
    
    warning: {
      backgroundColor: Colors.accent.warningLight,
      borderColor: Colors.accent.warning,
      borderWidth: 1,
      borderRadius: 8,
      padding: 12,
    } as ViewStyle,
    
    error: {
      backgroundColor: Colors.accent.errorLight,
      borderColor: Colors.accent.error,
      borderWidth: 1,
      borderRadius: 8,
      padding: 12,
    } as ViewStyle,
  },
};

export default DesignSystem;
