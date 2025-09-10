// 4pt grid system for consistent spacing
export const Spacing = {
  // Base unit: 4px
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,

  // Component specific spacing
  card: {
    padding: 16,
    margin: 12,
  },
  
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    minHeight: 48,
  },
  
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  
  screen: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  
  section: {
    marginBottom: 32,
  },
  
  list: {
    itemSpacing: 12,
    sectionSpacing: 24,
  },
  
  // Safe area insets (will be dynamically set)
  safeArea: {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
};

export default Spacing;