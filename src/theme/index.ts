import Colors from './colors';
import Spacing from './spacing';
import Typography from './typography';
import Shadows from './shadows';
import Radius from './radius';

export const Theme = {
  colors: Colors,
  spacing: Spacing,
  typography: Typography,
  shadows: Shadows,
  radius: Radius,
};

// Export individual modules for convenience
export { Colors, Spacing, Typography, Shadows, Radius };

// Helper function to create consistent component styles
export const createStyles = (theme: typeof Theme) => ({
  // Containers
  screenContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
  
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.screen.paddingHorizontal,
    paddingTop: theme.spacing.screen.paddingTop,
    paddingBottom: theme.spacing.screen.paddingBottom,
  },
  
  sectionContainer: {
    marginBottom: theme.spacing.section.marginBottom,
  },
  
  // Cards
  card: {
    backgroundColor: theme.colors.card.background,
    borderRadius: theme.radius.card.medium,
    padding: theme.spacing.card.padding,
    marginBottom: theme.spacing.card.margin,
    ...theme.shadows.card,
  },
  
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  
  // Buttons
  buttonBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.button.paddingHorizontal,
    paddingVertical: theme.spacing.button.paddingVertical,
    minHeight: theme.spacing.button.minHeight,
    borderRadius: theme.radius.button.medium,
  },
  
  buttonPrimary: {
    backgroundColor: theme.colors.button.primary,
    ...theme.shadows.button,
  },
  
  buttonSecondary: {
    backgroundColor: theme.colors.button.secondary,
    borderWidth: 1,
    borderColor: theme.colors.neutral[200],
  },
  
  buttonText: {
    color: theme.colors.text.inverse,
    ...theme.typography.button.medium,
  },
  
  buttonTextSecondary: {
    color: theme.colors.text.primary,
    ...theme.typography.button.medium,
  },
  
  // Inputs
  inputContainer: {
    marginBottom: theme.spacing.md,
  },
  
  inputLabel: {
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs,
    ...theme.typography.label.medium,
  },
  
  inputBase: {
    backgroundColor: theme.colors.input.background,
    borderWidth: 1,
    borderColor: theme.colors.input.border,
    borderRadius: theme.radius.input.default,
    paddingHorizontal: theme.spacing.input.paddingHorizontal,
    paddingVertical: theme.spacing.input.paddingVertical,
    minHeight: theme.spacing.input.minHeight,
    color: theme.colors.text.primary,
    ...theme.typography.body.medium,
  },
  
  inputFocused: {
    borderColor: theme.colors.input.borderFocused,
  },
  
  inputError: {
    borderColor: theme.colors.input.error,
  },
  
  // Text styles
  heading1: {
    color: theme.colors.text.primary,
    ...theme.typography.heading.h1,
  },
  
  heading2: {
    color: theme.colors.text.primary,
    ...theme.typography.heading.h2,
  },
  
  heading3: {
    color: theme.colors.text.primary,
    ...theme.typography.heading.h3,
  },
  
  heading4: {
    color: theme.colors.text.primary,
    ...theme.typography.heading.h4,
  },
  
  bodyLarge: {
    color: theme.colors.text.primary,
    ...theme.typography.body.large,
  },
  
  bodyMedium: {
    color: theme.colors.text.primary,
    ...theme.typography.body.medium,
  },
  
  bodySmall: {
    color: theme.colors.text.secondary,
    ...theme.typography.body.small,
  },
  
  caption: {
    color: theme.colors.text.tertiary,
    ...theme.typography.caption.medium,
  },
  
  // Lists
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.neutral[100],
  },
  
  listItemLast: {
    borderBottomWidth: 0,
  },
  
  // Utility styles
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  spaceBetween: {
    justifyContent: 'space-between',
  },
  
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  absoluteFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

export default Theme;