import type { Metadata } from 'next';
import { DM_Sans, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import { QueryProvider } from '@/components/providers/QueryProvider';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-manrope',
});

export const metadata: Metadata = {
  title: 'AirAware — Urban Air Quality Intelligence',
  description:
    'An environmental intelligence companion helping families understand live air quality, historical trends, and practical lower-emission daily routines.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${manrope.variable}`}>
      <body className="font-[var(--font-dm-sans),system-ui,sans-serif] antialiased">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
