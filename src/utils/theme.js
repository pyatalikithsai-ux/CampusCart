// src/utils/theme.js
// Premium glossy theme for CampusCart — charcoal + orange (order) + green (earn)
// Inspired by Swiggy/Zomato/Blinkit density and finish

export const colors = {
  // Core brand
  charcoal: '#1C1C1E',
  charcoalDark: '#0A0A0A',
  charcoalMid: '#232325',

  // Orderer mode — orange/red
  orderer: '#FF4D2E',
  ordererLight: '#FF6B45',
  ordererDark: '#E8401F',
  ordererBg: '#FFF1ED',

  // Runner mode — green
  runner: '#1A7A4C',
  runnerLight: '#28A06A',
  runnerDark: '#105A38',
  runnerBg: '#E9F7F0',

  // Surfaces
  white: '#ffffff',
  background: '#F5F4F0',
  cardBg: '#FCFCFA',
  cardBorder: '#ECECE5',

  // Text
  textPrimary: '#1C1C1E',
  textSecondary: '#999999',
  textLight: '#cccccc',
  textOnDark: '#ffffff',
  textOnDarkMuted: 'rgba(255,255,255,0.45)',

  // Status
  success: '#1A7A4C',
  successLight: '#E9F7F0',
  warning: '#B8860B',
  warningLight: '#FFF3D6',
  danger: '#C62828',
  dangerLight: '#FCE4E4',
};

export const fonts = {
  regular: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semibold: { fontWeight: '600' },
  bold: { fontWeight: '700' },
  extrabold: { fontWeight: '800' },
  black: { fontWeight: '900' },
};

// Swiggy-scale type sizes — small and dense, not oversized
export const type = {
  micro: 8,
  caption: 9,
  small: 10,
  body: 11,
  bodyLg: 12,
  label: 13,
  title: 15,
  heading: 17,
  display: 22,
};

export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 14,
  xxl: 17,
  full: 999,
};

// Glossy shadow presets
export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  banner: {
    shadowColor: colors.orderer,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  bannerGreen: {
    shadowColor: colors.runner,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  avatar: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
};

// Gradient color stops for use with expo-linear-gradient
export const gradients = {
  headerDark: ['#232325', '#141415', '#000000'],
  ordererActive: ['#FF6B45', '#FF4D2E', '#E8401F'],
  runnerActive: ['#28A06A', '#1A7A4C', '#105A38'],
  ordererBanner: ['#FF7A52', '#FF4D2E', '#E8401F'],
  cardSurface: ['#ffffff', '#FCFCFA'],
  avatarDark: ['#2C2C2E', '#0A0A0A'],
  avatarOrange: ['#FF6B45', '#E8401F'],
  liveBadge: ['#FFF1ED', '#FFE4DC'],
  ratingBadge: ['#28A06A', '#146040'],
};
