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
  // We will sync with localStorage on the client after the component has mounted.
  const [theme, setTheme] = useState<Theme>(initialTheme || 'system');

  useEffect(() => {
    // This effect runs only on the client, after the initial render, so it's safe to access localStorage.
    const storedTheme = localStorage.getItem(storageKey) as Theme | null;
    if (storedTheme) {
      setTheme(storedTheme);
    }
  }, [storageKey]);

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
      // Persist to localStorage and cookie for future server renders.
      localStorage.setItem(storageKey, newTheme);
      document.cookie = `theme=${newTheme};path=/;max-age=31536000`;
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
