'use client'

import { useTheme } from '@/presentation/contexts/ThemeContext'
import {
  WeatherMoon20Regular,
  WeatherSunny20Regular,
} from '@fluentui/react-icons'

interface ThemeToggleProps {
  transparent?: boolean
}

export function ThemeToggle({ transparent = false }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme()
  const Icon = isDark ? WeatherSunny20Regular : WeatherMoon20Regular

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      title={isDark ? 'Modo claro' : 'Modo escuro'}
      className={`theme-toggle flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
        transparent
          ? 'border-white/40 bg-white/10 text-white hover:bg-white/20'
          : 'border-[#d8d8d8] bg-white/70 text-[#1a1a1a] hover:border-[#298ee6] hover:bg-white'
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  )
}
