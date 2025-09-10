// Herculix Typography System - Military/Cyberpunk Inspired
export const HerculixTypography = {
  // Font Families
  fonts: {
    primary: 'monospace',        // System monospace for tech feel
    secondary: 'sans-serif',     // Clean sans-serif for readability
    display: 'monospace',        // Monospace for headers/display text
    code: 'monospace',           // Code/technical elements
  },
  
  // Font Weights
  weights: {
    light: '300',
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    heavy: '800',
    black: '900',
  },
  
  // Font Sizes - Military Code Names
  sizes: {
    // Micro sizes
    ghost: 8,          // Smallest text
    stealth: 10,       // Captions, legal text
    scout: 11,         // Small labels
    
    // Base sizes
    recruit: 12,       // Small body text
    soldier: 14,       // Default body text
    sergeant: 16,      // Large body text, buttons
    
    // Mid sizes
    lieutenant: 18,    // Subheadings
    captain: 20,       // Section headers
    major: 24,         // Page headers
    
    // Large sizes
    colonel: 28,       // Large headers
    general: 32,       // Main titles
    commander: 40,     // Hero titles
    legend: 48,        // Massive display text
  },
  
  // Line Heights
  lineHeights: {
    tight: 1.1,        // Dense text
    normal: 1.4,       // Default
    relaxed: 1.6,      // Comfortable reading
    loose: 1.8,        // Very spaced
  },
  
  // Letter Spacing - Military Precision
  letterSpacing: {
    tight: -0.5,       // Condensed
    normal: 0,         // Default
    wide: 1,           // Spaced
    march: 2,          // Military spacing
    command: 3,        // Command spacing
    legend: 4,         // Legendary spacing
    epic: 6,           // Epic hero spacing
    mythic: 8,         // Mythic level spacing
  },
  
  // Text Styles - Predefined combinations
  styles: {
    // Headers
    heroTitle: {
      fontFamily: 'monospace',
      fontSize: 48,
      fontWeight: '900',
      letterSpacing: 8,
      lineHeight: 1.1,
    },
    
    commandTitle: {
      fontFamily: 'monospace',
      fontSize: 32,
      fontWeight: '800',
      letterSpacing: 6,
      lineHeight: 1.2,
    },
    
    sectionHeader: {
      fontFamily: 'monospace',
      fontSize: 24,
      fontWeight: '700',
      letterSpacing: 3,
      lineHeight: 1.3,
    },
    
    subHeader: {
      fontFamily: 'monospace',
      fontSize: 18,
      fontWeight: '600',
      letterSpacing: 2,
      lineHeight: 1.4,
    },
    
    // Body Text
    bodyLarge: {
      fontFamily: 'sans-serif',
      fontSize: 16,
      fontWeight: '400',
      letterSpacing: 0,
      lineHeight: 1.6,
    },
    
    bodyRegular: {
      fontFamily: 'sans-serif',
      fontSize: 14,
      fontWeight: '400',
      letterSpacing: 0,
      lineHeight: 1.5,
    },
    
    bodySmall: {
      fontFamily: 'sans-serif',
      fontSize: 12,
      fontWeight: '400',
      letterSpacing: 0,
      lineHeight: 1.4,
    },
    
    // Special Elements
    buttonPrimary: {
      fontFamily: 'monospace',
      fontSize: 16,
      fontWeight: '700',
      letterSpacing: 2,
      lineHeight: 1.2,
    },
    
    buttonSecondary: {
      fontFamily: 'monospace',
      fontSize: 14,
      fontWeight: '600',
      letterSpacing: 1,
      lineHeight: 1.2,
    },
    
    // Technical/Data
    dataLabel: {
      fontFamily: 'monospace',
      fontSize: 10,
      fontWeight: '500',
      letterSpacing: 1,
      lineHeight: 1.2,
    },
    
    dataValue: {
      fontFamily: 'monospace',
      fontSize: 20,
      fontWeight: '700',
      letterSpacing: 1,
      lineHeight: 1.1,
    },
    
    // Navigation
    navLabel: {
      fontFamily: 'monospace',
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.5,
      lineHeight: 1.2,
    },
    
    // Form Elements
    inputLabel: {
      fontFamily: 'sans-serif',
      fontSize: 14,
      fontWeight: '500',
      letterSpacing: 0,
      lineHeight: 1.3,
    },
    
    inputText: {
      fontFamily: 'sans-serif',
      fontSize: 16,
      fontWeight: '400',
      letterSpacing: 0,
      lineHeight: 1.4,
    },
    
    // Status/Alerts
    warningText: {
      fontFamily: 'monospace',
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 1,
      lineHeight: 1.3,
    },
    
    errorText: {
      fontFamily: 'monospace',
      fontSize: 14,
      fontWeight: '700',
      letterSpacing: 1,
      lineHeight: 1.3,
    },
    
    successText: {
      fontFamily: 'monospace',
      fontSize: 14,
      fontWeight: '600',
      letterSpacing: 1,
      lineHeight: 1.3,
    },
  },
  
  // Text Transforms
  transforms: {
    uppercase: 'uppercase',
    lowercase: 'lowercase',
    capitalize: 'capitalize',
    none: 'none',
  },
  
  // Text Decorations
  decorations: {
    underline: 'underline',
    strikethrough: 'line-through',
    none: 'none',
  },
};

// Helper function to create text styles
export const createTextStyle = ({
  size = HerculixTypography.sizes.soldier,
  weight = HerculixTypography.weights.regular,
  family = HerculixTypography.fonts.secondary,
  letterSpacing = HerculixTypography.letterSpacing.normal,
  lineHeight = HerculixTypography.lineHeights.normal,
  transform = HerculixTypography.transforms.none,
  decoration = HerculixTypography.decorations.none,
}) => ({
  fontFamily: family,
  fontSize: size,
  fontWeight: weight,
  letterSpacing,
  lineHeight: size * lineHeight,
  textTransform: transform,
  textDecorationLine: decoration,
});

// Responsive text scaling (for different screen sizes)
export const getResponsiveTextSize = (baseSize, scale = 1) => {
  return Math.round(baseSize * scale);
};

// Text style presets for components
export const ComponentTypography = {
  logo: {
    ...HerculixTypography.styles.heroTitle,
    textTransform: 'uppercase',
  },
  
  brandName: {
    ...HerculixTypography.styles.commandTitle,
    textTransform: 'uppercase',
  },
  
  tagline: {
    ...HerculixTypography.styles.dataLabel,
    textTransform: 'uppercase',
  },
  
  featureTitle: {
    ...HerculixTypography.styles.dataLabel,
    textTransform: 'uppercase',
  },
  
  buttonText: {
    ...HerculixTypography.styles.buttonPrimary,
    textTransform: 'uppercase',
  },
  
  navText: {
    ...HerculixTypography.styles.navLabel,
    textTransform: 'uppercase',
  },
}; 