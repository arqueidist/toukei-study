import { describe, expect, it } from 'vitest'
import {
  buildFsrsDueQueue,
  countFsrsDue,
  createEmptyCard,
  isValidFsrsCardMap,
  nextFsrsDueTimestamp,
  previewRatings,
  retrievability,
  scheduleCard,
  summarizeFsrs,
} from '../src/lib/fsrs'
import { exportProgressJson, importProgressJson } from '../src/lib/storage'
import type { QuizQuestion, UserProgress } from '../src/types/toukei'

const DAY_MS = 86_400_000
const T0 = 1_700_000_000_000

const SAMPLE_QUIZZES: QuizQuestion[] = ['q-1', 'q-2', 'q-3', 'q-4'].map((id) => ({
  id,
  stage: 1,
  lessonId: 'scales',
  stemJa: `問題 ${id}`,
  optionsJa: ['A', 'B'],
  correctIndex: 0,
  explanationZh: '解析',
  hintZh: '提示',
}))

describe('FSRS-4.5 scheduling and retrievability', () => {
  it('produces exact initial intervals and decays retrievability to 0.9 at stability days', () => {
    const empty = createEmptyCard('q-1', T0)
    expect(previewRatings(empty, T0)).toEqual([
      { rating: 1, interval: '1分钟' },
      { rating: 2, interval: '5分钟' },
      { rating: 3, interval: '10分钟' },
      { rating: 4, interval: '6天' },
    ])

    const easy = scheduleCard(empty, 4, T0)
    expect(easy.card.state).toBe('review')
    expect(easy.card.reps).toBe(1)
    expect(easy.card.scheduledDays).toBe(6)
    expect(retrievability(easy.card, T0)).toBeCloseTo(1, 10)
    // Exact FSRS-4.5 property: R(t = S days) = (1 + 19/81)^(-0.5) = 0.9
    expect(retrievability(easy.card, T0 + easy.card.stability * DAY_MS)).toBeCloseTo(0.9, 10)
    expect(retrievability(easy.card, T0 + 20 * DAY_MS)).toBeLessThan(0.9)

    // Review transitions: lapse vs good vs easy
    const reviewAt = T0 + 6 * DAY_MS
    const lapsed = scheduleCard(easy.card, 1, reviewAt)
    const hard = scheduleCard(easy.card, 2, reviewAt)
    const good = scheduleCard(easy.card, 3, reviewAt)
    const againEasy = scheduleCard(easy.card, 4, reviewAt)
    expect(lapsed.card.state).toBe('relearning')
    expect(lapsed.card.lapses).toBe(1)
    expect(lapsed.interval).toBe('5分钟')
    expect(againEasy.card.stability).toBeGreaterThan(good.card.stability)
    expect(good.card.stability).toBeGreaterThan(hard.card.stability)
  })

  it('regrading from pre-answer snapshot does not double-increment reps', () => {
    const base = createEmptyCard('q-1', T0)
    const initial = scheduleCard(base, 3, T0).card
    const regraded = scheduleCard(base, 1, T0).card
    expect(initial.reps).toBe(1)
    expect(regraded.reps).toBe(1)
    expect(regraded.due).toBe(T0 + 60_000)
  })
})

describe('buildFsrsDueQueue and summarizeFsrs', () => {
  it('sorts overdue cards by lowest retrievability first and bootstraps legacy wrongQuizIds', () => {
    const c1 = scheduleCard(createEmptyCard('q-1', T0), 4, T0).card // stability 5.8, due T0+6d
    const c2 = scheduleCard(createEmptyCard('q-2', T0), 1, T0).card // stability 0.4, due T0+1m
    const c3 = scheduleCard(createEmptyCard('q-3', T0 + 9 * DAY_MS), 4, T0 + 9 * DAY_MS).card // future

    const now = T0 + 10 * DAY_MS
    const cards = { 'q-1': c1, 'q-2': c2, 'q-3': c3 }
    // q-4 is legacy wrong with no FSRS card; q-3 is wrong but already scheduled in the future
    const queue = buildFsrsDueQueue(SAMPLE_QUIZZES, cards, ['q-4', 'q-3'], now)

    // c2 has much lower retrievability than c1 at T0 + 10d, then legacy q-4 enters immediately
    expect(queue.map((q) => q.id)).toEqual(['q-2', 'q-1', 'q-4'])

    const summary = summarizeFsrs(SAMPLE_QUIZZES, cards, ['q-4', 'q-3'], now)
    expect(summary.trackedCount).toBe(4)
    expect(summary.cardCount).toBe(3)
    expect(summary.legacyWrongCount).toBe(1)
    expect(summary.dueCount).toBe(3)
    expect(summary.avgRetrievability).not.toBeNull()
    expect(summary.avgRetrievability!).toBeGreaterThan(0)
    expect(summary.avgRetrievability!).toBeLessThan(1)
  })

  it('tracks the earliest upcoming due timestamp and refreshes due counts once elapsed', () => {
    const missed = scheduleCard(createEmptyCard('q-1', T0), 1, T0).card // due at T0 + 1 min
    const good = scheduleCard(createEmptyCard('q-2', T0), 3, T0).card // due at T0 + 10 min
    const fresh = createEmptyCard('q-3', T0) // state === 'new' ignored
    const cards = { 'q-1': missed, 'q-2': good, 'q-3': fresh }

    expect(countFsrsDue(cards, [], T0)).toBe(0)
    expect(nextFsrsDueTimestamp(cards, T0)).toBe(T0 + 60_000)

    // Once 1 minute elapses, q-1 becomes due and next wakeup advances to q-2 (10 min)
    expect(countFsrsDue(cards, [], T0 + 60_200)).toBe(1)
    expect(nextFsrsDueTimestamp(cards, T0 + 60_200)).toBe(T0 + 600_000)

    // Once both are due, no future wakeup is needed
    expect(countFsrsDue(cards, [], T0 + 600_200)).toBe(2)
    expect(nextFsrsDueTimestamp(cards, T0 + 600_200)).toBeNull()
  })
})

describe('storage.ts FSRS backward compatibility', () => {
  it('imports legacy v1 backups without fsrsCards and round-trips backups with fsrsCards', () => {
    const legacy: UserProgress = {
      version: 1,
      completedLessonIds: ['scales'],
      completedLabIds: [],
      wrongQuizIds: ['q-1'],
      quizHistory: [{ quizId: 'q-1', selectedIndex: 1, correct: false, timestamp: T0 }],
    }
    const exportedLegacy = exportProgressJson(legacy)
    expect(exportedLegacy).not.toContain('fsrsCards')
    expect(importProgressJson(exportedLegacy)).toEqual({ ok: true, data: legacy })

    const card = scheduleCard(createEmptyCard('q-1', T0), 1, T0).card
    const withFsrs: UserProgress = {
      ...legacy,
      fsrsCards: { 'q-1': card },
    }
    const exportedWithFsrs = exportProgressJson(withFsrs)
    expect(exportedWithFsrs).toContain('fsrsCards')
    expect(importProgressJson(exportedWithFsrs)).toEqual({ ok: true, data: withFsrs })

    // Malformed fsrsCards must be rejected
    expect(isValidFsrsCardMap(null)).toBe(false)
    expect(isValidFsrsCardMap([])).toBe(false)
    expect(isValidFsrsCardMap({ 'q-1': { ...card, id: 'wrong-key' } })).toBe(false)
    expect(isValidFsrsCardMap({ 'q-1': { ...card, state: 'broken' } })).toBe(false)
    expect(
      importProgressJson(JSON.stringify({ ...legacy, fsrsCards: { 'q-1': { bad: true } } })).ok,
    ).toBe(false)
  })
})
