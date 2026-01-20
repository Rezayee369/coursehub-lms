'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpenCheck, GraduationCap, PenTool, Zap, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/providers/language-provider';
import ThemeSwitcher from '@/components/theme-switcher';
import LanguageSwitcher from '@/components/language-switcher';
import { useEffect, useState } from 'react';

export default function LandingPage() {
  const { t } = useTranslation();
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <BookOpenCheck className="h-7 w-7 text-primary" />
          <span className="font-bold">{t('appName')}</span>
        </Link>
        <nav className="flex flex-1 items-center justify-end gap-2">
          <ThemeSwitcher />
          <LanguageSwitcher />
          <Button variant="ghost" asChild>
            <Link href="/login">{t('landing.login')}</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">{t('landing.getStarted')}</Link>
          </Button>
        </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-24 text-center md:py-32 lg:py-40">
          <div className="container">
            <h1 className="text-4xl font-extrabold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl bg-gradient-to-br from-primary via-blue-400 to-purple-500 bg-clip-text text-transparent">
              {t('landing.heroTitle')}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
              {t('landing.heroSubtitle')}
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <Button size="lg" asChild>
                <Link href="/signup">{t('landing.startFree')}</Link>
              </Button>
              <Button size="lg" variant="outline">
                {t('landing.browseCourses')}
              </Button>
            </div>
          </div>
        </section>

        <section className="py-20 md:py-28 bg-muted/50">
          <div className="container">
            <div className="mb-16 text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {t('landing.featuresTitle')}
              </h2>
              <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
                {t('landing.featuresSubtitle')}
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              <Card className="border-0 bg-transparent shadow-none text-center">
                <CardHeader className="flex flex-col items-center gap-4">
                   <div className="rounded-full bg-primary/10 p-4 flex-shrink-0">
                    <GraduationCap className="h-8 w-8 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{t('landing.feature1Title')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {t('landing.feature1Desc')}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-transparent shadow-none text-center">
                <CardHeader className="flex flex-col items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-4 flex-shrink-0">
                    <PenTool className="h-8 w-8 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{t('landing.feature2Title')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {t('landing.feature2Desc')}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-transparent shadow-none text-center">
                <CardHeader className="flex flex-col items-center gap-4">
                  <div className="rounded-full bg-primary/10 p-4 flex-shrink-0">
                    <ShieldCheck className="h-8 w-8 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{t('landing.feature3Title')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    {t('landing.feature3Desc')}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="container flex h-16 items-center justify-between text-sm text-muted-foreground">
          <p>&copy; {year} {t('appName')}. {t('landing.footerRights')}</p>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-foreground">{t('landing.footerTerms')}</Link>
            <Link href="#" className="hover:text-foreground">{t('landing.footerPrivacy')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
