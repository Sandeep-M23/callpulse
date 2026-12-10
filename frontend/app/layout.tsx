import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';

import { TanstackProvider } from '@/context/tanstack';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'CallPulse · Live operations',
  description: 'Live call center dashboard',
};

// Light only: the product uses a single white + purple theme.
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang='en'
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      style={{ colorScheme: 'light' }}
    >
      <body className='flex min-h-full flex-col'>
        <TanstackProvider>
          <TooltipProvider>{children}</TooltipProvider>
          <Toaster theme='light' />
        </TanstackProvider>
      </body>
    </html>
  );
}
