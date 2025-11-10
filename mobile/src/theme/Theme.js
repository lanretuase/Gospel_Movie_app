/**
 * Gospel Movies App Theme
 * Consistent design system for mobile app
 */

export const Colors = {
  // Primary colors
  primary: '#e50914',
  primaryDark: '#b8070f',
  primaryLight: '#ff4757',
  
  // Secondary colors
  secondary: '#ffd700',
  secondaryDark: '#ffb300',
  secondaryLight: '#ffeb3b',
  
  // Background colors
  background: '#141414',
  surface: '#1f1f1f',
  surfaceLight: '#2d2d2d',
  
  // Text colors
  textPrimary: '#ffffff',
  textSecondary: '#b3b3b3',
  textMuted: '#737373',
  
  // Accent colors
  accent: '#00d4aa',
  success: '#46d369',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
  
  // Neutral colors
  white: '#ffffff',
  black: '#000000',
  gray100: '#f7fafc',
  gray200: '#edf2f7',
  gray300: '#e2e8f0',
  gray400: '#cbd5e0',
  gray500: '#a0aec0',
  gray600: '#718096',
  gray700: '#4a5568',
  gray800: '#2d3748',
  gray900: '#1a202c',
  
  // Overlay colors
  overlay: 'rgba(0, 0, 0, 0.7)',
  overlayLight: 'rgba(0, 0, 0, 0.5)',
  overlayDark: 'rgba(0, 0, 0, 0.9)',
  
  // Border colors
  border: '#333333',
  borderLight: '#404040',
  
  // Gradient colors
  gradientPrimary: ['#667eea', '#764ba2'],
  gradientGold: ['#ffd700', '#ffb347'],
  gradientDark: ['#141414', '#1f1f1f'],
};

export const Fonts = {
  // Font families
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semiBold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
  
  // Font sizes
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36,
  '5xl': 48,
  '6xl': 60,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
  '4xl': 96,
};

export const BorderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
};

export const Shadows = {
  sm: {
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  xl: {
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 16,
  },
};

export const Layout = {
  // Screen dimensions
  window: {
    width: 375, // Default iPhone width
    height: 812, // Default iPhone height
  },
  
  // Common dimensions
  headerHeight: 60,
  tabBarHeight: 70,
  movieCardWidth: 120,
  movieCardHeight: 180,
  
  // Breakpoints
  breakpoints: {
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
  },
};

export const Animation = {
  // Duration
  fast: 150,
  normal: 300,
  slow: 500,
  
  // Easing
  easeInOut: 'ease-in-out',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  linear: 'linear',
};

// Component-specific styles
export const ComponentStyles = {
  // Button styles
  button: {
    primary: {
      backgroundColor: Colors.primary,
      borderRadius: BorderRadius.md,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
    },
    secondary: {
      backgroundColor: 'transparent',
      borderColor: Colors.primary,
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderRadius: BorderRadius.md,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.lg,
    },
  },
  
  // Input styles
  input: {
    default: {
      backgroundColor: Colors.surface,
      borderColor: Colors.border,
      borderWidth: 1,
      borderRadius: BorderRadius.md,
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.md,
      color: Colors.textPrimary,
      fontSize: Fonts.base,
    },
    focused: {
      borderColor: Colors.primary,
    },
    error: {
      borderColor: Colors.error,
    },
  },
  
  // Card styles
  card: {
    default: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.lg,
      padding: Spacing.md,
      ...Shadows.md,
    },
    elevated: {
      backgroundColor: Colors.surface,
      borderRadius: BorderRadius.lg,
      padding: Spacing.lg,
      ...Shadows.lg,
    },
  },
  
  // Movie card styles
  movieCard: {
    container: {
      width: Layout.movieCardWidth,
      marginRight: Spacing.md,
    },
    image: {
      width: Layout.movieCardWidth,
      height: Layout.movieCardHeight,
      borderRadius: BorderRadius.md,
    },
    title: {
      color: Colors.textPrimary,
      fontSize: Fonts.sm,
      fontFamily: Fonts.medium,
      marginTop: Spacing.sm,
      textAlign: 'center',
    },
    rating: {
      color: Colors.secondary,
      fontSize: Fonts.xs,
      fontFamily: Fonts.regular,
      textAlign: 'center',
      marginTop: Spacing.xs,
    },
  },
  
  // Header styles
  header: {
    container: {
      height: Layout.headerHeight,
      backgroundColor: Colors.background,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: Spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: Colors.border,
    },
    title: {
      color: Colors.textPrimary,
      fontSize: Fonts.lg,
      fontFamily: Fonts.bold,
      flex: 1,
      textAlign: 'center',
    },
  },
};

// Utility functions
export const getResponsiveFontSize = (size, scale = 1) => {
  return Math.round(size * scale);
};

export const getResponsiveSpacing = (spacing, scale = 1) => {
  return Math.round(spacing * scale);
};

export const hexToRgba = (hex, alpha = 1) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export default {
  Colors,
  Fonts,
  Spacing,
  BorderRadius,
  Shadows,
  Layout,
  Animation,
  ComponentStyles,
  getResponsiveFontSize,
  getResponsiveSpacing,
  hexToRgba,
};
