import { Platform } from 'react-native';

const fontFamily = Platform.select({
  ios: {
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
    black: 'System',
  },
  android: {
    regular: 'Roboto',
    medium: 'Roboto-Medium',
    semiBold: 'Roboto-Medium',
    bold: 'Roboto-Bold',
    black: 'Roboto-Black',
  },
  default: {
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
    black: 'System',
  },
});

export const Typography = {
  // Font families
  fontFamily,

  // Font sizes
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    display: 40,
    giant: 48,
  },

  // Font weights
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    black: '900' as const,
  },

  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },

  // Letter spacing
  letterSpacing: {
    tighter: -0.5,
    tight: -0.25,
    normal: 0,
    wide: 0.25,
    wider: 0.5,
    widest: 1,
  },

  // Text styles
  heading: {
    h1: {
      fontSize: 40,
      fontWeight: '700' as const,
      lineHeight: 48,
      letterSpacing: -0.5,
      fontFamily: fontFamily.bold,
    },
    h2: {
      fontSize: 32,
      fontWeight: '700' as const,
      lineHeight: 40,
      letterSpacing: -0.5,
      fontFamily: fontFamily.bold,
    },
    h3: {
      fontSize: 24,
      fontWeight: '600' as const,
      lineHeight: 32,
      letterSpacing: -0.25,
      fontFamily: fontFamily.semiBold,
    },
    h4: {
      fontSize: 20,
      fontWeight: '600' as const,
      lineHeight: 28,
      letterSpacing: -0.25,
      fontFamily: fontFamily.semiBold,
    },
    h5: {
      fontSize: 18,
      fontWeight: '600' as const,
      lineHeight: 24,
      letterSpacing: 0,
      fontFamily: fontFamily.semiBold,
    },
    h6: {
      fontSize: 16,
      fontWeight: '600' as const,
      lineHeight: 20,
      letterSpacing: 0,
      fontFamily: fontFamily.semiBold,
    },
  },

  body: {
    large: {
      fontSize: 18,
      fontWeight: '400' as const,
      lineHeight: 28,
      letterSpacing: 0,
      fontFamily: fontFamily.regular,
    },
    medium: {
      fontSize: 16,
      fontWeight: '400' as const,
      lineHeight: 24,
      letterSpacing: 0,
      fontFamily: fontFamily.regular,
    },
    small: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 20,
      letterSpacing: 0,
      fontFamily: fontFamily.regular,
    },
  },

  caption: {
    large: {
      fontSize: 14,
      fontWeight: '500' as const,
      lineHeight: 18,
      letterSpacing: 0.25,
      fontFamily: fontFamily.medium,
    },
    medium: {
      fontSize: 12,
      fontWeight: '500' as const,
      lineHeight: 16,
      letterSpacing: 0.25,
      fontFamily: fontFamily.medium,
    },
    small: {
      fontSize: 11,
      fontWeight: '500' as const,
      lineHeight: 14,
      letterSpacing: 0.25,
      fontFamily: fontFamily.medium,
    },
  },

  button: {
    large: {
      fontSize: 16,
      fontWeight: '600' as const,
      lineHeight: 20,
      letterSpacing: 0.5,
      fontFamily: fontFamily.semiBold,
      textTransform: 'none' as const,
    },
    medium: {
      fontSize: 14,
      fontWeight: '600' as const,
      lineHeight: 18,
      letterSpacing: 0.5,
      fontFamily: fontFamily.semiBold,
      textTransform: 'none' as const,
    },
    small: {
      fontSize: 12,
      fontWeight: '600' as const,
      lineHeight: 16,
      letterSpacing: 0.5,
      fontFamily: fontFamily.semiBold,
      textTransform: 'none' as const,
    },
  },

  label: {
    large: {
      fontSize: 14,
      fontWeight: '500' as const,
      lineHeight: 18,
      letterSpacing: 0.25,
      fontFamily: fontFamily.medium,
    },
    medium: {
      fontSize: 12,
      fontWeight: '500' as const,
      lineHeight: 16,
      letterSpacing: 0.25,
      fontFamily: fontFamily.medium,
    },
    small: {
      fontSize: 11,
      fontWeight: '500' as const,
      lineHeight: 14,
      letterSpacing: 0.25,
      fontFamily: fontFamily.medium,
    },
  },
};

export default Typography;