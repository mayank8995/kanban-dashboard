export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'kanban-dashboard/theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark'

const darkQuery = (): MediaQueryList | null =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY)
    : null

export const readStoredTheme = (): Theme | null => {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(value) ? value : null
  } catch {
    return null
  }
}

export const storeTheme = (theme: Theme): boolean => {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}

export const getSystemTheme = (): Theme => (darkQuery()?.matches ? 'dark' : 'light')

export const subscribeToSystemTheme = (onChange: () => void): (() => void) => {
  const query = darkQuery()
  if (!query) return () => {}
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export const applyThemePreference = (preference: Theme | null): void => {
  const root = document.documentElement
  if (preference) {
    root.dataset.theme = preference
  } else {
    delete root.dataset.theme
  }
}
