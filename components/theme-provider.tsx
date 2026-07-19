'use client'

import { createContext, useContext, useEffect, useState } from 'react'

interface ThemeContextType {
  darkMode: boolean
  accentColor: string
  compactView: boolean
  setTheme: (settings: { darkMode?: boolean; accentColor?: string; compactView?: boolean }) => void
}

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  accentColor: '#f26522',
  compactView: false,
  setTheme: () => {},
})

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState(false)
  const [accentColor, setAccentColor] = useState('#f26522')
  const [compactView, setCompactView] = useState(false)

  const applyTheme = (isDark: boolean, accent: string, isCompact: boolean) => {
    if (typeof document === 'undefined') return
    const root = document.documentElement

    if (isDark) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }

    if (isCompact) {
      root.classList.add('compact-view')
    } else {
      root.classList.remove('compact-view')
    }

    root.style.setProperty('--primary', accent)
    root.style.setProperty('--accent', accent)
    root.style.setProperty('--accent-color', accent)
    root.style.setProperty('--accent-gradient', `linear-gradient(135deg, ${accent} 0%, ${accent}dd 100%)`)
  }

  useEffect(() => {
    const saved = localStorage.getItem('focus_studio_settings')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        const isDark = Boolean(parsed.darkMode)
        const accent = parsed.accentColor || '#f26522'
        const isCompact = Boolean(parsed.compactView)
        setDarkMode(isDark)
        setAccentColor(accent)
        setCompactView(isCompact)
        applyTheme(isDark, accent, isCompact)
      } catch (e) {
        console.error(e)
      }
    }
  }, [])

  const setTheme = ({ darkMode: newDark, accentColor: newAccent, compactView: newCompact }: { darkMode?: boolean; accentColor?: string; compactView?: boolean }) => {
    setDarkMode(prevDark => {
      const nextDark = newDark !== undefined ? newDark : prevDark
      setAccentColor(prevAccent => {
        const nextAccent = newAccent !== undefined ? newAccent : prevAccent
        setCompactView(prevCompact => {
          const nextCompact = newCompact !== undefined ? newCompact : prevCompact
          applyTheme(nextDark, nextAccent, nextCompact)
          return nextCompact
        })
        return nextAccent
      })
      return nextDark
    })
  }

  return (
    <ThemeContext.Provider value={{ darkMode, accentColor, compactView, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => useContext(ThemeContext)
