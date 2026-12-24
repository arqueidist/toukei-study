export type ColorSchemeOverride = 'light' | 'dark' | null

export const COLOR_SCHEME_STORAGE_KEY = 'toukei-study.color-scheme'

export function readStoredColorScheme(): ColorSchemeOverride {
  try {
    const raw = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)
    return raw === 'light' || raw === 'dark' ? raw : null
  } catch {
    return null
  }
}

export function getSystemColorScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function resolveEffectiveColorScheme(
  override: ColorSchemeOverride = readStoredColorScheme(),
  system: 'light' | 'dark' = getSystemColorScheme(),
): 'light' | 'dark' {
  return override ?? system
}

export function applyColorSchemeMeta(override: ColorSchemeOverride) {
  if (typeof document === 'undefined') return
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (meta) meta.content = override ?? 'light dark'
}

/**
 * Two-state toggle following Modern Web Guidance:
 * - Target = opposite of currently rendered scheme.
 * - If target matches current system preference, remove stored override so we return to system default.
 * - Otherwise store the literal override ('light' | 'dark').
 */
export function computeNextColorScheme(
  currentOverride: ColorSchemeOverride,
  system: 'light' | 'dark',
): ColorSchemeOverride {
  const rendered = resolveEffectiveColorScheme(currentOverride, system)
  const target: 'light' | 'dark' = rendered === 'dark' ? 'light' : 'dark'
  return target === system ? null : target
}

export function toggleColorScheme(): ColorSchemeOverride {
  const next = computeNextColorScheme(readStoredColorScheme(), getSystemColorScheme())
  try {
    if (next === null) localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY)
    else localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, next)
  } catch {
    /* Storage may be blocked; still update meta for current session. */
  }
  applyColorSchemeMeta(next)
  return next
}
