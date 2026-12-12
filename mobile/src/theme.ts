import { useColorScheme } from 'react-native';

export const mood = {
  colors: ['#DC2626', '#EA580C', '#B88E52', '#65A30D', '#16A34A'],
  bg: ['#FEE2E2', '#FFEDD5', '#F3EAE0', '#ECFCCB', '#DCFCE7'],
  bgDark: ['#3B1A1A', '#3A2314', '#322B22', '#25301A', '#16301F'],
  labels: ['Rough', 'Low', 'Okay', 'Good', 'Great'],
  icons: [
    'sentiment-very-dissatisfied',
    'sentiment-dissatisfied',
    'sentiment-neutral',
    'sentiment-satisfied',
    'sentiment-very-satisfied',
  ] as const,
};

export type Palette = {
  background: string;
  surface: string; // cards
  surfaceLow: string;
  surfaceContainer: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  moodBg: string[];
  dark: boolean;
};

export const light: Palette = {
  background: '#FAF8F5',
  surface: '#FFFFFF',
  surfaceLow: '#F5F1EB',
  surfaceContainer: '#EFEAE2',
  primary: '#4F46E5',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EEF2FF',
  onPrimaryContainer: '#312E81',
  onSurface: '#1C1917',
  onSurfaceVariant: '#57534E',
  outline: '#78716C',
  outlineVariant: '#E6E0D6',
  moodBg: mood.bg,
  dark: false,
};

export const dark: Palette = {
  background: '#121110',
  surface: '#1E1C19',
  surfaceLow: '#191714',
  surfaceContainer: '#2B2824',
  primary: '#A5B4FC',
  onPrimary: '#1E1B4B',
  primaryContainer: '#262452',
  onPrimaryContainer: '#E0E7FF',
  onSurface: '#F5F2ED',
  onSurfaceVariant: '#A8A29E',
  outline: '#78716C',
  outlineVariant: '#37332E',
  moodBg: mood.bgDark,
  dark: true,
};

export type ThemePref = 'auto' | 'light' | 'dark';

export function usePalette(pref: ThemePref = 'auto'): Palette {
  const system = useColorScheme();
  const scheme = pref === 'auto' ? system : pref;
  return scheme === 'dark' ? dark : light;
}

// Spacing, radii and type scale from the Stitch style sheet (8px grid).
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, card: 18, full: 9999 };

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
};

export const type = {
  headlineLg: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  headlineMd: { fontFamily: font.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  titleLg: { fontFamily: font.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.1 },
  titleMd: { fontFamily: font.semibold, fontSize: 15, lineHeight: 20 },
  bodyLg: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  bodyMd: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  labelLg: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
  labelMd: { fontFamily: font.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
  labelSm: { fontFamily: font.medium, fontSize: 11, lineHeight: 14, letterSpacing: 0.2 },
};
