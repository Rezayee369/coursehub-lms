import type { Metadata } from 'next';
import { PT_Sans, Vazirmatn } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import ClientShell from '@/components/client-shell';
import { Toaster } from '@/components/ui/toaster';

const ptSans = PT_Sans({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-pt-sans',
});

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '700'],
  variable: '--font-vazirmatn',
});

export const metadata: Metadata = {
  title: 'CourseHub - Modern Learning Platform',
  description: 'A modern learning platform for students and instructors.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn(ptSans.variable, vazirmatn.variable)} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans antialiased">
        <ClientShell>{children}</ClientShell>
        <Toaster />
      </body>
    </html>
  );
}
