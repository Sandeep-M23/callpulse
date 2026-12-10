'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

// Both icons render; CSS picks one, so there is no hydration mismatch.
export const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button
      variant='ghost'
      size='icon'
      className='size-8'
      aria-label='Toggle colour theme'
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <Sun className='size-4 dark:hidden' />
      <Moon className='hidden size-4 dark:block' />
    </Button>
  );
};
