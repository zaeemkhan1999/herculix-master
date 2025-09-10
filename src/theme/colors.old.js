// Herculix Brand Colors - Eye-Friendly Dark Theme
export const HerculixColors = {
  // Primary Brand Colors - Softer Ocean Blue Theme
  primary: {
    ocean: '#0EA5E9',          // Main brand blue - calming and professional
    sky: '#38BDF8',            // Lighter blue for highlights
    deep: '#0284C7',           // Deeper blue for depth
    navy: '#0C4A6E',           // Dark blue for accents
  },
  
  // Secondary Colors - Warm Grays
  secondary: {
    charcoal: '#374151',       // Dark warm gray
    slate: '#4B5563',          // Medium gray
    stone: '#6B7280',          // Light gray
    silver: '#9CA3AF',         // Brightest gray
    mist: '#D1D5DB',           // Very light gray
  },
  
  // Dark Theme - True Blacks
  dark: {
    void: '#000000',           // Pure black
    shadow: '#0A0A0A',         // Near black
    coal: '#111111',           // Dark charcoal
    slate: '#1A1A1A',          // Medium dark
  },
  
  // Light Elements
  light: {
    snow: '#FFFFFF',           // Pure white
    pearl: '#F8FAFC',          // Off white
    mist: '#F1F5F9',           // Light gray
    fog: '#E2E8F0',            // Medium light gray
  },
  
  // Neutral Colors
  neutral: {
    black: '#000000',          // Pure black
    charcoal: '#374151',       // Dark gray
    slate: '#4B5563',          // Medium gray
    gray: '#6B7280',           // Light gray
  },
  
  // Text Colors
  text: {
    primary: '#FFFFFF',        // Primary text (white)
    secondary: '#9CA3AF',      // Secondary text (light gray)
  },
  
  // Accent Colors - Easy on Eyes
  accent: {
    emerald: '#10B981',        // Success green
    amber: '#F59E0B',          // Warning amber
    coral: '#F97316',          // Energy orange
    sunset: '#F59E0B',         // Sunset orange
    violet: '#8B5CF6',         // Premium purple
    mint: '#6EE7B7',           // Soft mint
    neon: '#00D4FF',           // Bright neon blue
    crimson: '#EF4444',        // Error red
  },
  
  // Status Colors
  status: {
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
    info: '#0EA5E9',
  },
  
  // Opacity Variants
  opacity: {
    ocean10: 'rgba(14, 165, 233, 0.1)',
    ocean20: 'rgba(14, 165, 233, 0.2)',
    ocean30: 'rgba(14, 165, 233, 0.3)',
    charcoal10: 'rgba(55, 65, 81, 0.1)',
    charcoal20: 'rgba(55, 65, 81, 0.2)',
    white10: 'rgba(255, 255, 255, 0.1)',
    white20: 'rgba(255, 255, 255, 0.2)',
    white30: 'rgba(255, 255, 255, 0.3)',
    emerald10: 'rgba(16, 185, 129, 0.1)',
    emerald20: 'rgba(16, 185, 129, 0.2)',
    neon10: 'rgba(0, 212, 255, 0.1)',
    neon20: 'rgba(0, 212, 255, 0.2)',
    crimson10: 'rgba(239, 68, 68, 0.1)',
  },

  // Background colors
  background: {
    primary: '#000000',         // Pure black background
    secondary: '#0A0A0A',       // Near black
    tertiary: '#111111',        // Dark charcoal
  }
};

// Gradient Combinations - Softer Transitions
export const HerculixGradients = {
  primary: ['#0EA5E9', '#0284C7'],       // Ocean to Deep
  secondary: ['#38BDF8', '#0EA5E9'],     // Sky to Ocean
  dark: ['#000000', '#111111', '#000000'], // Void to Coal to Void
  charcoal: ['#374151', '#4B5563'],      // Charcoal to Slate
  power: ['#0EA5E9', '#0C4A6E', '#075985'], // Power gradient
  success: ['#10B981', '#059669'],       // Success gradient
};

// Component-specific color schemes
export const ComponentColors = {
  button: {
    primary: HerculixColors.primary.ocean,
    primaryHover: HerculixColors.primary.deep,
    secondary: HerculixColors.secondary.charcoal,
    disabled: HerculixColors.secondary.silver,
  },
  
  input: {
    background: HerculixColors.opacity.white10,
    border: HerculixColors.opacity.ocean30,
    borderFocus: HerculixColors.primary.ocean,
    text: HerculixColors.light.snow,
    placeholder: HerculixColors.secondary.silver,
  },
  
  text: {
    primary: HerculixColors.light.snow,
    secondary: HerculixColors.light.pearl,
    muted: HerculixColors.secondary.silver,
    accent: HerculixColors.primary.ocean,
    link: HerculixColors.primary.sky,
  },
  
  background: {
    primary: HerculixColors.dark.void,
    secondary: HerculixColors.dark.shadow,
    card: HerculixColors.dark.coal,
    overlay: HerculixColors.opacity.charcoal20,
  }
}; 