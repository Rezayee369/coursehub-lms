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
  initialTheme?: 'light' | 'dark';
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
  initialTheme,
  storageKey = 'theme',
}: ThemeProviderProps) {
  // Initialize state with the server-provided theme to prevent hydration mismatch.
  const [theme, setTheme] = useState<Theme>(initialTheme || 'system');

  useEffect(() => {
    const root = window.document.documentElement;

    root.classList.remove('light', 'dark');

    let systemTheme: Theme = 'light';
    if (theme === 'system') {
      // This also needs to be client-side only as it uses `window`.
      systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    }
    
    const effectiveTheme = theme === 'system' ? systemTheme : theme;

    root.classList.add(effectiveTheme);
  }, [theme]);

  const value: ThemeProviderState = {
    theme,
    setTheme: useCallback((newTheme: Theme) => {
      // Persist to cookie for future server renders.
      document.cookie = `${storageKey}=${newTheme};path=/;max-age=31536000`;
      // Update state
      setTheme(newTheme);
    }, [storageKey]),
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
