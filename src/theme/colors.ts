export const Colors = {
  // Primary brand colors
  primary: {
    50: '#EEF2FF',
    100: '#E0E7FF',
    200: '#C7D2FE',
    300: '#A5B4FC',
    400: '#818CF8',
    500: '#6A5AE0', // Main brand color (deeper purple)
    600: '#5A4FCF',
    700: '#4C3FB8',
    800: '#3E329A',
    900: '#312E81',
  },

  // Accent colors
  accent: {
    success: '#10B981',
    successLight: '#D1FAE5',
    warning: '#FBBF24',
    warningLight: '#FEF3C7',
    error: '#EF4444',
    errorLight: '#FEE2E2',
    info: '#3B82F6',
    infoLight: '#DBEAFE',
  },

  // Neutral colors
  neutral: {
    0: '#FFFFFF',
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    1000: '#000000',
  },

  // Semantic colors
  background: {
    primary: '#FFFFFF',
    secondary: '#F8FAFC',
    tertiary: '#F1F5F9',
    elevated: '#FFFFFF',
    overlay: 'rgba(15, 23, 42, 0.5)',
  },

  text: {
    primary: '#1E293B',
    secondary: '#64748B',
    tertiary: '#94A3B8',
    inverse: '#FFFFFF',
    link: '#6A5AE0',
    disabled: '#CBD5E1',
  },

  // Component specific
  card: {
    background: '#FFFFFF',
    border: '#E2E8F0',
    shadow: 'rgba(0, 0, 0, 0.08)',
  },

  button: {
    primary: '#6A5AE0',
    primaryPressed: '#5A4FCF',
    secondary: '#F1F5F9',
    secondaryPressed: '#E2E8F0',
    text: '#6A5AE0',
    disabled: '#E2E8F0',
  },

  input: {
    background: '#F8FAFC',
    border: '#E2E8F0',
    borderFocused: '#6A5AE0',
    placeholder: '#94A3B8',
    error: '#EF4444',
  },

  // Gradient definitions
  gradients: {
    primary: ['#6A5AE0', '#818CF8'],
    success: ['#10B981', '#059669'],
    sunset: ['#F093FB', '#F5576C'],
    ocean: ['#4FACFE', '#00F2FE'],
    fire: ['#FA709A', '#FEE140'],
    purple: ['#667eea', '#764ba2'],
  },

  // Workout specific colors
  workout: {
    push: '#6A5AE0',
    pull: '#10B981',
    legs: '#F093FB',
    cardio: '#3B82F6',
    rest: '#94A3B8',
  },

  // Nutrition specific colors
  nutrition: {
    protein: '#6A5AE0',
    carbs: '#FBBF24',
    fats: '#F093FB',
    calories: '#10B981',
  },

  // Progress specific colors
  progress: {
    workout: '#EF4444',
    nutrition: '#3B82F6',
    both: '#FBBF24',
    none: '#E2E8F0',
  },
};

// Dark mode colors (future implementation)
export const DarkColors = {
  ...Colors,
  background: {
    primary: '#0F172A',
    secondary: '#1E293B',
    tertiary: '#334155',
    elevated: '#1E293B',
    overlay: 'rgba(0, 0, 0, 0.7)',
  },
  text: {
    primary: '#F1F5F9',
    secondary: '#94A3B8',
    tertiary: '#64748B',
    inverse: '#0F172A',
    link: '#818CF8',
    disabled: '#475569',
  },
  card: {
    background: '#1E293B',
    border: '#334155',
    shadow: 'rgba(0, 0, 0, 0.3)',
  },
};

// Legacy colors for backward compatibility
export const HerculixColors = {
  primary: {
    ocean: Colors.primary[500],
    sky: Colors.primary[400],
    deep: Colors.primary[600],
    navy: Colors.primary[800],
    midnight: Colors.neutral[1000],
  },
  secondary: {
    charcoal: Colors.neutral[700],
    slate: Colors.neutral[600],
    stone: Colors.neutral[500],
    silver: Colors.neutral[400],
    mist: Colors.neutral[300],
    gray: Colors.neutral[500],
  },
  dark: {
    void: Colors.neutral[1000],
    shadow: '#0A0A0A',
    coal: Colors.neutral[900],
    slate: Colors.neutral[800],
    charcoal: Colors.neutral[700],
    midnight: Colors.neutral[1000],
    obsidian: '#1a1a1a',
    abyss: '#000000',
    cardBackground: '#1E293B',
    cardBorder: '#334155',
  },
  light: {
    snow: Colors.neutral[0],
    pearl: Colors.neutral[50],
    cloud: Colors.neutral[100],
  },
  success: {
    emerald: Colors.accent.success,
    mint: Colors.accent.successLight,
  },
  warning: {
    amber: Colors.accent.warning,
    honey: Colors.accent.warningLight,
  },
  error: {
    crimson: Colors.accent.error,
    rose: Colors.accent.errorLight,
  },
  // Legacy opacity colors
  opacity: {
    white5: 'rgba(255, 255, 255, 0.05)',
    white05: 'rgba(255, 255, 255, 0.05)',
    white10: 'rgba(255, 255, 255, 0.1)',
    white15: 'rgba(255, 255, 255, 0.15)',
    white20: 'rgba(255, 255, 255, 0.2)',
    white30: 'rgba(255, 255, 255, 0.3)',
    white50: 'rgba(255, 255, 255, 0.5)',
    white60: 'rgba(255, 255, 255, 0.6)',
    white70: 'rgba(255, 255, 255, 0.7)',
    white80: 'rgba(255, 255, 255, 0.8)',
    white90: 'rgba(255, 255, 255, 0.9)',
    black10: 'rgba(0, 0, 0, 0.1)',
    black20: 'rgba(0, 0, 0, 0.2)',
    black30: 'rgba(0, 0, 0, 0.3)',
    black50: 'rgba(0, 0, 0, 0.5)',
    black70: 'rgba(0, 0, 0, 0.7)',
    black80: 'rgba(0, 0, 0, 0.8)',
    black90: 'rgba(0, 0, 0, 0.9)',
    ocean10: 'rgba(14, 165, 233, 0.1)',
    ocean20: 'rgba(14, 165, 233, 0.2)',
    ocean30: 'rgba(14, 165, 233, 0.3)',
    charcoal10: 'rgba(55, 65, 81, 0.1)',
    charcoal20: 'rgba(55, 65, 81, 0.2)',
    emerald10: 'rgba(16, 185, 129, 0.1)',
    emerald20: 'rgba(16, 185, 129, 0.2)',
    neon10: 'rgba(0, 212, 255, 0.1)',
    neon20: 'rgba(0, 212, 255, 0.2)',
    crimson10: 'rgba(239, 68, 68, 0.1)',
  },
  // Legacy accent colors
  accent: {
    emerald: '#10B981',
    amber: '#F59E0B',
    coral: '#F97316',
    sunset: '#F59E0B',
    violet: '#8B5CF6',
    mint: '#6EE7B7',
    neon: '#00D4FF',
    crimson: '#EF4444',
    ocean: '#0ea5e9',
    teal: '#14b8a6',
    purple: '#8B5CF6',
    red: '#EF4444',
  },
  // Legacy status colors
  status: {
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
    info: '#0EA5E9',
  },
  // Legacy text colors
  text: {
    primary: '#FFFFFF',
    secondary: '#9CA3AF',
  },
  // Legacy neutral colors
  neutral: {
    gray: '#6b7280',
  },
  // Legacy background colors
  background: {
    primary: '#000000',
    secondary: '#0A0A0A',
    tertiary: '#111111',
  },
};

// Legacy gradients
export const HerculixGradients = {
  primary: ['#0EA5E9', '#0284C7'],
  secondary: ['#38BDF8', '#0EA5E9'],
  dark: ['#000000', '#111111', '#000000'],
  charcoal: ['#374151', '#4B5563'],
  power: ['#0EA5E9', '#0C4A6E', '#075985'],
  success: ['#10B981', '#059669'],
  ocean: Colors.gradients.ocean,
  sunset: Colors.gradients.sunset,
  fire: Colors.gradients.fire,
  purple: Colors.gradients.purple,
  darkness: ['#000000', '#111111', '#000000'],
};

export default Colors;