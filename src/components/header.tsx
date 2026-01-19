'use client';
import ThemeSwitcher from './theme-switcher';
import LanguageSwitcher from './language-switcher';
import { SidebarTrigger } from './ui/sidebar';
import { useTranslation } from '@/providers/language-provider';

export default function Header() {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <div className="md:hidden">
        <SidebarTrigger />
      </div>
      <h1 className="text-xl font-semibold">{t('dashboard.title')}</h1>
      <div className="flex items-center gap-2 ms-auto">
        <ThemeSwitcher />
        <LanguageSwitcher />
      </div>
    </header>
  );
}
