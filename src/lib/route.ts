import { DEFAULT_LAB_ID, DEFAULT_LESSON_ID } from '../data/meta'

export const TABS = {
  lesson: '学习路径',
  tools: '互动实验室',
  quiz: '日语读表刷题',
  lab: 'SPSS 实操',
  words: '中日术语大全',
} as const

export type Tab = keyof typeof TABS

export interface RouteState {
  tab: Tab
  id: string
}

export function isTab(value: string): value is Tab {
  return Object.hasOwn(TABS, value)
}

export function defaultIdFor(tab: Tab): string {
  if (tab === 'lesson') return DEFAULT_LESSON_ID
  if (tab === 'lab') return DEFAULT_LAB_ID
  return ''
}

export function parseHash(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '').trim()
  if (!cleaned) return { tab: 'lesson', id: DEFAULT_LESSON_ID }
  const slash = cleaned.indexOf('/')
  const rawTab = slash === -1 ? cleaned : cleaned.slice(0, slash)
  if (!isTab(rawTab)) return { tab: 'lesson', id: DEFAULT_LESSON_ID }
  const rawId = slash === -1 ? '' : cleaned.slice(slash + 1)
  let decoded = ''
  if (rawId) {
    try {
      decoded = decodeURIComponent(rawId)
    } catch {
      decoded = ''
    }
  }
  return { tab: rawTab, id: decoded || defaultIdFor(rawTab) }
}

export function formatHash(tab: Tab, id: string): string {
  const cleanId = id.trim()
  if (!cleanId) return `#${tab}`
  return `#${tab}/${encodeURIComponent(cleanId)}`
}
