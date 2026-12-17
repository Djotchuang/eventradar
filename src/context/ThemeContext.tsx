// Colours for light and dark mode, shared through the Context API.
//
//   const { colors, isDark } = useTheme();
//   <View style={{ backgroundColor: colors.bg }} />
//
import { createContext, ReactNode, useContext } from 'react';
import { useColorScheme } from 'react-native';

export const lightColors = {
  bg: '#f3f4f6',
  card: '#ffffff',
  text: '#111827',
  muted: '#6b7280',
  border: '#e5e7eb',
  primary: '#0f766e',
  primaryText: '#ffffff',
  danger: '#dc2626',
  success: '#16a34a',
};

export const darkColors: typeof lightColors = {
  bg: '#0b1120',
  card: '#1f2937',
  text: '#f9fafb',
  muted: '#9ca3af',
  border: '#374151',
  primary: '#2dd4bf',
  primaryText: '#042f2e',
  danger: '#f87171',
  success: '#4ade80',
};

export type Colors = typeof lightColors;

const ThemeContext = createContext<{ colors: Colors; isDark: boolean }>({ colors: lightColors, isDark: false });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const isDark = useColorScheme() === 'dark';
  return (
    <ThemeContext.Provider value={{ colors: isDark ? darkColors : lightColors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
