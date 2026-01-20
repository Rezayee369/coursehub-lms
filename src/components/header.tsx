import { useTheme } from '@/providers/theme-provider';
import { useLanguage } from '@/providers/language-provider';
import { Moon, Sun, Languages } from 'lucide-react';

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang } = useLanguage();

  return (
    <div className="flex items-center gap-2">
      <button onClick={toggleTheme} className="p-2 rounded">
        {theme === 'dark' ? <Sun /> : <Moon />}
      </button>

      <button onClick={toggleLang} className="p-2 rounded">
        <Languages />
        <span className="ms-1 text-sm">{lang.toUpperCase()}</span>
      </button>
    </div>
  );
}
