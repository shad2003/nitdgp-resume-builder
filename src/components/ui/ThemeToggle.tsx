import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../../store/useThemeStore';
import { useAuthStore } from '../../store/useAuthStore';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  className = '',
  showLabel = false,
}) => {
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const user = useAuthStore((s) => s.user);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => toggleTheme(user?.emailVerified ? user.uid : null)}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`theme-toggle inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#0F172A] hover:border-violet-500/60 text-slate-300 hover:text-white transition-colors ${
        showLabel ? 'px-2.5 py-1.5 text-xs font-medium' : 'p-1.5'
      } ${className}`}
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      ) : (
        <Moon className="w-3.5 h-3.5 text-violet-500 shrink-0" />
      )}
      {showLabel && <span>{isDark ? 'Light' : 'Dark'}</span>}
    </button>
  );
};
