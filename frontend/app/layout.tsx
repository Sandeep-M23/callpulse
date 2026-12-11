import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';

import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TanstackProvider } from '@/context/tanstack';
import './globals.css';

// Body font, exposed as --font-inter for Tailwind's font-sans.
const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

// Monospace font, exposed as --font-geist-mono for Tailwind's font-mono.
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

// Browser tab title and page description.
export const metadata: Metadata = {
  title: 'CallPulse · Live operations',
  description: 'Live call center dashboard',
};

// Root HTML shell with fonts, query client, tooltips and toasts.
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
