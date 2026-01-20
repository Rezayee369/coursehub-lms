import { PT_Sans, Vazirmatn } from 'next/font/google';

export const ptSans = PT_Sans({
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  variable: '--font-pt-sans',
  display: 'swap',
});

export const vazirmatn = Vazirmatn({
  subsets: ['latin', 'arabic'],
  weight: ['400', '700'],
  variable: '--font-vazirmatn',
  display: 'swap',
});
