'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';

type Theme = 'light' | 'dark' | 'system';

interface ThemeProviderProps {
  children: ReactNode;
  storageKey?: string;
}

interface ThemeProviderState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeProviderContext = createContext<ThemeProviderState | undefined>(
  undefined
);

export function ThemeProvider({
  children,
  storageKey = 'theme',
}: ThemeProviderProps) {
  // Default to 'system' to avoid hydration mismatch. Client will update from cookie.
  const [theme, setThemeState] = useState<Theme>('system');

  useEffect(() => {
    // This effect runs only on the client.
    const cookieValue = (document.cookie || '')
      .split('; ')
      .find(row => row.startsWith(`${storageKey}=`))
      ?.split('=')[1];

    const storedTheme = cookieValue as Theme | undefined;

    if (storedTheme && ['light', 'dark', 'system'].includes(storedTheme)) {
      setThemeState(storedTheme);
    }
  }, [storageKey]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
        .matches
        ? 'dark'
        : 'light';
      root.classList.add(systemTheme);
      return;
    }

    root.classList.add(theme);
  }, [theme]);

  const setTheme = useCallback(
    (newTheme: Theme) => {
      document.cookie = `${storageKey}=${newTheme};path=/;max-age=31536000`;
      setThemeState(newTheme);
    },
    [storageKey]
  );

  const value: ThemeProviderState = {
    theme,
    setTheme,
  };

  return (
    <ThemeProviderContext.Provider value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (context === undefined)
    throw new Error('useTheme must be used within a ThemeProvider');

  return context;
};
