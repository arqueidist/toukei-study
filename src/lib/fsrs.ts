import type { QuizQuestion } from '../types/toukei'

export type FsrsRating = 1 | 2 | 3 | 4
export type FsrsState = 'new' | 'learning' | 'review' | 'relearning'

export interface FsrsCard {
  id: string
  state: FsrsState
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  reps: number
  lapses: number
  due: number
  lastReview: number | null
}

export type FsrsCardMap = Record<string, FsrsCard>

const minute = 60_000
const day = 1440 * minute

// FSRS-4.5, target retention 0.9 (the interval in days equals stability).
// https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm
const w = [
  0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61,
]

const VALID_STATES = new Set<string>(['new', 'learning', 'review', 'relearning'])

export function createEmptyCard(id: string, now: number): FsrsCard {
  return {
    id,
    state: 'new',
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    due: now,
    lastReview: null,
  }
}

function elapsed(card: FsrsCard, now: number) {
  return Math.max(0, now - (card.lastReview ?? now)) / day
}

export function retrievability(card: FsrsCard, now: number) {
  if (!card.stability || card.lastReview === null) return 0
  return (1 + ((19 / 81) * elapsed(card, now)) / card.stability) ** -0.5
}

export function scheduleCard(card: FsrsCard, rating: FsrsRating, now: number) {
  let { state, stability: s, difficulty: d, lapses } = card
  let minutes = 0
  let days = 0
  if (state === 'new') {
    s = w[rating - 1]
    d = w[4] - (rating - 3) * w[5]
    minutes = [1, 5, 10, 0][rating - 1]
    state = minutes ? 'learning' : 'review'
    if (!minutes) days = Math.round(s)
  } else if (state === 'review') {
    const r = retrievability(card, now)
    const nextD = w[7] * w[4] + (1 - w[7]) * (d - w[6] * (rating - 3))
    if (rating === 1) {
      const forgotten = w[11] * d ** -w[12] * ((s + 1) ** w[13] - 1) * Math.exp(w[14] * (1 - r))
      s = Math.max(0.1, Math.min(s, forgotten))
      lapses++
      state = 'relearning'
      minutes = 5
    } else {
      const gain = Math.exp(w[8]) * (11 - d) * s ** -w[9] * Math.expm1(w[10] * (1 - r))
      s *= 1 + gain * (rating === 2 ? w[15] : rating === 4 ? w[16] : 1)
      days = Math.max(1, Math.round(s))
    }
    d = Math.max(1, Math.min(10, nextD))
  } else if (rating <= 2) {
    // Short learning steps do not count as further lapses.
    minutes = rating === 1 ? 5 : 10
  } else {
    days = Math.max(1, Math.round(s)) + (rating === 4 ? 1 : 0)
    state = 'review'
  }
  days = Math.min(36500, days)
  const intervalMs = minutes * minute + days * day
  const next: FsrsCard = {
    ...card,
    state,
    stability: s,
    difficulty: d,
    lapses,
    reps: card.reps + 1,
    elapsedDays: Math.floor(elapsed(card, now)),
    scheduledDays: days,
    lastReview: now,
    due: now + intervalMs,
  }
  return { card: next, intervalMs, interval: minutes ? minutes + '分钟' : days + '天' }
}

export function previewRatings(card: FsrsCard, now: number) {
  return ([1, 2, 3, 4] as const).map((rating) => ({
    rating,
    interval: scheduleCard(card, rating, now).interval,
  }))
}

export function isValidFsrsCard(v: unknown, expectedId?: string): v is FsrsCard {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const c = v as Record<string, unknown>
  if (typeof c.id !== 'string' || !c.id.trim()) return false
  if (expectedId !== undefined && c.id !== expectedId) return false
  if (typeof c.state !== 'string' || !VALID_STATES.has(c.state)) return false
  const nonNegFinite = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0
  const nonNegInt = (x: unknown) => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0
  if (!nonNegFinite(c.stability) || !nonNegFinite(c.difficulty) || (c.difficulty as number) > 10)
    return false
  if (
    !nonNegInt(c.elapsedDays) ||
    !nonNegInt(c.scheduledDays) ||
    !nonNegInt(c.reps) ||
    !nonNegInt(c.lapses)
  )
    return false
  if (!nonNegFinite(c.due)) return false
  if (c.lastReview !== null && !nonNegFinite(c.lastReview)) return false
  return true
}

export function isValidFsrsCardMap(v: unknown): v is FsrsCardMap {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const entries = Object.entries(v as Record<string, unknown>)
  return entries.every(([k, card]) => k.trim().length > 0 && isValidFsrsCard(card, k))
}

function urgency(a: FsrsCard, b: FsrsCard, now: number) {
  return retrievability(a, now) - retrievability(b, now) || a.due - b.due
}

export function buildFsrsDueQueue(
  quizzes: readonly QuizQuestion[],
  cards: FsrsCardMap | undefined,
  wrongQuizIds: readonly string[],
  now: number,
): QuizQuestion[] {
  const cardMap = cards ?? {}
  const wrongSet = new Set(wrongQuizIds)
  const overdue: QuizQuestion[] = []
  const legacyWrong: QuizQuestion[] = []

  for (const q of quizzes) {
    const card = cardMap[q.id]
    if (card && card.state !== 'new') {
      if (card.due <= now) overdue.push(q)
    } else if (wrongSet.has(q.id)) {
      legacyWrong.push(q)
    }
  }

  overdue.sort((a, b) => urgency(cardMap[a.id], cardMap[b.id], now))
  return overdue.concat(legacyWrong)
}

export function summarizeFsrs(
  quizzes: readonly QuizQuestion[],
  cards: FsrsCardMap | undefined,
  wrongQuizIds: readonly string[],
  now: number,
) {
  const cardMap = cards ?? {}
  const wrongSet = new Set(wrongQuizIds)
  let trackedCards = 0
  let legacyWrongCount = 0
  let retrievabilitySum = 0

  for (const q of quizzes) {
    const card = cardMap[q.id]
    if (card && card.state !== 'new') {
      trackedCards++
      retrievabilitySum += retrievability(card, now)
    } else if (wrongSet.has(q.id)) {
      legacyWrongCount++
    }
  }

  const dueQueue = buildFsrsDueQueue(quizzes, cardMap, wrongQuizIds, now)
  const trackedCount = trackedCards + legacyWrongCount
  const avgRetrievability = trackedCards > 0 ? retrievabilitySum / trackedCards : null

  return {
    trackedCount,
    cardCount: trackedCards,
    legacyWrongCount,
    dueCount: dueQueue.length,
    avgRetrievability,
  }
}

export function nextFsrsDueTimestamp(
  cards: FsrsCardMap | undefined,
  now: number,
): number | null {
  if (!cards) return null
  let earliest: number | null = null
  for (const c of Object.values(cards)) {
    if (c.state !== 'new' && c.due > now) {
      if (earliest === null || c.due < earliest) earliest = c.due
    }
  }
  return earliest
}

export function countFsrsDue(
  cards: FsrsCardMap | undefined,
  wrongQuizIds: readonly string[],
  now: number,
): number {
  const cardMap = cards ?? {}
  let due = 0
  for (const c of Object.values(cardMap)) {
    if (c.state !== 'new' && c.due <= now) due++
  }
  for (const wrongId of wrongQuizIds) {
    const c = cardMap[wrongId]
    if (!c || c.state === 'new') due++
  }
  return due
}
