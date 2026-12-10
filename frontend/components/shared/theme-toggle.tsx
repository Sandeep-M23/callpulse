'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

// Both icons render; CSS picks one, so there is no hydration mismatch.
export const ThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type='button'
      aria-label='Toggle colour theme'
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      className='bg-surface-raised text-subtle-foreground hover:text-foreground focus-visible:ring-ring grid size-9 place-items-center rounded-full shadow-[0_1px_3px_#0508114d] outline-none focus-visible:ring-2'
    >
      <Sun className='size-4 dark:hidden' />
      <Moon className='hidden size-4 dark:block' />
    </button>
  );
};
