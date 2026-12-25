import type { UserProgress } from '../types/toukei'
import { isValidFsrsCardMap } from './fsrs'
const key = 'toukei-study.progress'
const softwareKey = 'toukei-study.software-version'
export type SoftwareVersion = '26' | '27+' | 'jamovi'

export function loadPreferredSoftware(): SoftwareVersion {
  try {
    const v = localStorage.getItem(softwareKey)
    if (v === '26' || v === '27+' || v === 'jamovi') return v
  } catch {
    /* Storage may be disabled. */
  }
  return '26'
}

export function savePreferredSoftware(version: SoftwareVersion) {
  try {
    localStorage.setItem(softwareKey, version)
  } catch {
    /* Storage may be disabled. */
  }
}
const ids = (v: unknown) =>
  Array.isArray(v) &&
  v.every((id) => typeof id === 'string' && id.trim()) &&
  new Set(v).size === v.length
export function importProgressJson(
  raw: string,
): { ok: true; data: UserProgress } | { ok: false; error: string } {
  try {
    const p = JSON.parse(raw)
    if (
      p?.version === 1 &&
      ids(p.completedLessonIds) &&
      ids(p.completedLabIds) &&
      ids(p.wrongQuizIds) &&
      Array.isArray(p.quizHistory) &&
      p.quizHistory.every(
        (a: UserProgress['quizHistory'][number]) =>
          a &&
          typeof a.quizId === 'string' &&
          a.quizId.trim() &&
          Number.isSafeInteger(a.selectedIndex) &&
          a.selectedIndex >= 0 &&
          typeof a.correct === 'boolean' &&
          Number.isFinite(a.timestamp) &&
          a.timestamp >= 0,
      ) &&
      (p.fsrsCards === undefined || isValidFsrsCardMap(p.fsrsCards))
    )
      return { ok: true, data: p }
  } catch {
    return { ok: false, error: '无法解析 JSON，请检查文件。' }
  }
  return { ok: false, error: '进度格式或版本不兼容。' }
}
export function loadProgress(): UserProgress {
  try {
    const result = importProgressJson(localStorage.getItem(key) ?? 'null')
    if (result.ok) return result.data
  } catch {
    /* Storage may be disabled. */
  }
  return {
    version: 1,
    completedLessonIds: [],
    completedLabIds: [],
    wrongQuizIds: [],
    quizHistory: [],
  }
}
export function exportProgressJson(p: UserProgress) {
  const { version, completedLessonIds, completedLabIds, wrongQuizIds } = p
  const quizHistory = p.quizHistory.map(({ quizId, selectedIndex, correct, timestamp }) => ({
    quizId,
    selectedIndex,
    correct,
    timestamp,
  }))
  const base: UserProgress = {
    version,
    completedLessonIds,
    completedLabIds,
    wrongQuizIds,
    quizHistory,
  }
  if (p.fsrsCards && Object.keys(p.fsrsCards).length > 0) {
    const cleanCards: NonNullable<UserProgress['fsrsCards']> = {}
    for (const [cardId, c] of Object.entries(p.fsrsCards)) {
      cleanCards[cardId] = {
        id: c.id,
        state: c.state,
        stability: c.stability,
        difficulty: c.difficulty,
        elapsedDays: c.elapsedDays,
        scheduledDays: c.scheduledDays,
        reps: c.reps,
        lapses: c.lapses,
        due: c.due,
        lastReview: c.lastReview,
      }
    }
    base.fsrsCards = cleanCards
  }
  return JSON.stringify(base, null, 2)
}
export function saveProgress(p: UserProgress) {
  try {
    localStorage.setItem(key, JSON.stringify(p))
    return true
  } catch {
    return false
  }
}
export function parseNumericAnswer(raw: string) {
  const s = raw
    .replace(/[０-９．，－＋]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
    .replace(/[−ー]/g, '-')
    .trim()
  if (!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(s)) return null
  const n = Number(s.replaceAll(',', ''))
  return Number.isFinite(n) ? n : null
}
export function checkNumericTolerance(raw: string, expected: number, tolerance: number) {
  const n = parseNumericAnswer(raw)
  if (n === null || !Number.isFinite(expected) || !Number.isFinite(tolerance) || tolerance < 0)
    return false
  return (
    Math.abs(n - expected) <=
    tolerance + (tolerance ? Number.EPSILON * Math.max(Math.abs(expected), Math.abs(n)) : 0)
  )
}
