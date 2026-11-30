import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import {
  applyThemePreference,
  getSystemTheme,
  readStoredTheme,
  storeTheme,
  subscribeToSystemTheme,
  type Theme,
} from './theme'

const getServerTheme = (): Theme => 'light'

export function useTheme() {
  const [preference, setPreference] = useState<Theme | null>(readStoredTheme)
  const systemTheme = useSyncExternalStore(subscribeToSystemTheme, getSystemTheme, getServerTheme)
  const theme = preference ?? systemTheme

  useEffect(() => {
    applyThemePreference(preference)
  }, [preference])

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    setPreference(next)
    storeTheme(next)
  }, [theme])

  return { theme, isSystemTheme: preference === null, toggleTheme }
}
