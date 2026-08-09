/**
 * Morandi dark-green design system.
 * All greens stay low-saturation and muted — no neon / bright greens.
 */
export const colors = {
  // Primary palette
  deepGreen: '#385C2B',
  softGreen: '#598547',
  grayGreen: '#D9D9D9',
  cream: '#F5E8CF',
  brown: '#8B6F4E',

  // Surfaces
  background: '#385C2B',
  backgroundSecondary: '#456B35',
  card: '#D9D9D9',
  cardMuted: '#456B35',
  divider: '#D9D9D9',
  overlay: 'rgba(56, 92, 43, 0.72)',

  // Text
  textPrimary: '#F6F0E6',
  textSecondary: '#B8B89D',
  textTertiary: '#9E9E84',
  textOnLight: '#385C2B',
  textOnLightSecondary: '#598547',
  textOnButton: '#F6F0E6',

  // Interactive
  interactive: '#598547',
  interactiveMuted: '#4A6B3A',
  accent: '#F5E8CF',
  accentBrown: '#8B6F4E',

  // Tab bar (node 93:180 — white floating pill, muted sage-green icons)
  tabBarBackground: '#FFFFFF',
  tabIconInactive: '#8A9A7A',
  tabIconActive: '#F6F0E6',
  tabLabelInactive: '#9E9E84',
  tabLabelActive: '#F6F0E6',
  tabIndicator: '#598547',

  // Semantic (kept within palette)
  hotspot: '#8B6F4E',
  decline: '#8B6F4E',
  accept: '#598547',
} as const;

export type ColorToken = keyof typeof colors;
