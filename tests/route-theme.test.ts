import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatHash, parseHash } from '../src/lib/route'
import {
  COLOR_SCHEME_STORAGE_KEY,
  computeNextColorScheme,
  readStoredColorScheme,
  resolveEffectiveColorScheme,
} from '../src/lib/theme'
import { loadPreferredSoftware, savePreferredSoftware } from '../src/lib/storage'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('hash route parsing and formatting', () => {
  it('defaults safely on empty, unknown, or malformed hashes', () => {
    expect(parseHash('')).toEqual({ tab: 'lesson', id: 'scales' })
    expect(parseHash('#unknown/foo')).toEqual({ tab: 'lesson', id: 'scales' })
    expect(parseHash('#words/%E0%A4%A')).toEqual({ tab: 'words', id: '' })
    expect(parseHash('#lab')).toEqual({ tab: 'lab', id: 'lab-01' })
  })

  it('round-trips tabs and encoded Japanese IDs', () => {
    const hash = formatHash('words', '有意確率')
    expect(hash).toBe('#words/%E6%9C%89%E6%84%8F%E7%A2%BA%E7%8E%87')
    expect(parseHash(hash)).toEqual({ tab: 'words', id: '有意確率' })
    expect(formatHash('quiz', '')).toBe('#quiz')
    expect(parseHash('#tools/advisor')).toEqual({ tab: 'tools', id: 'advisor' })
  })
})

describe('two-state dark mode toggle', () => {
  it('switches to opposite override and reverts to system when matching system preference', () => {
    // OS light: system -> dark override -> revert to system (null)
    expect(resolveEffectiveColorScheme(null, 'light')).toBe('light')
    expect(computeNextColorScheme(null, 'light')).toBe('dark')
    expect(computeNextColorScheme('dark', 'light')).toBeNull()

    // OS switched to dark while pinned to dark: keep pin until user toggles to light -> stores 'light'
    expect(resolveEffectiveColorScheme('dark', 'dark')).toBe('dark')
    expect(computeNextColorScheme('dark', 'dark')).toBe('light')

    // OS dark: system -> light override -> revert to system (null)
    expect(computeNextColorScheme(null, 'dark')).toBe('light')
    expect(computeNextColorScheme('light', 'dark')).toBeNull()
  })

  it('reads only valid stored schemes and tolerates blocked storage', () => {
    const map = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => map.set(k, v),
      removeItem: (k: string) => map.delete(k),
    })
    expect(readStoredColorScheme()).toBeNull()
    map.set(COLOR_SCHEME_STORAGE_KEY, 'invalid')
    expect(readStoredColorScheme()).toBeNull()
    map.set(COLOR_SCHEME_STORAGE_KEY, 'dark')
    expect(readStoredColorScheme()).toBe('dark')
  })
})

describe('preferred software persistence', () => {
  it('stores and validates SPSS / jamovi version preference', () => {
    const map = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => map.set(k, v),
    })
    expect(loadPreferredSoftware()).toBe('26')
    savePreferredSoftware('jamovi')
    expect(loadPreferredSoftware()).toBe('jamovi')
    map.set('toukei-study.software-version', 'bad')
    expect(loadPreferredSoftware()).toBe('26')
  })
})
