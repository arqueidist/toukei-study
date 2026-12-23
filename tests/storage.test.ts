import { it, expect, vi, afterEach } from 'vitest'
import {
  loadProgress,
  saveProgress,
  importProgressJson,
  exportProgressJson,
  parseNumericAnswer,
  checkNumericTolerance,
} from '../src/lib/storage'
afterEach(() => {
  vi.unstubAllGlobals()
})
it('round trips records and recovers from damaged storage', () => {
  let data = '{'
  vi.stubGlobal('localStorage', {
    getItem: () => data,
    setItem: (_: string, value: string) => {
      data = value
    },
  })
  const empty = loadProgress()
  expect(empty).toEqual({
    version: 1,
    completedLessonIds: [],
    completedLabIds: [],
    wrongQuizIds: [],
    quizHistory: [],
  })
  const p = {
    ...empty,
    completedLessonIds: ['scales'],
    completedLabIds: ['lab-01'],
    wrongQuizIds: ['q'],
    quizHistory: [{ quizId: 'q', selectedIndex: 0, correct: false, timestamp: 123 }],
  }
  saveProgress(p)
  expect(loadProgress()).toEqual(p)
  expect(importProgressJson(exportProgressJson(p))).toEqual({ ok: true, data: p })
  for (const raw of [
    '{',
    'null',
    '[]',
    '{}',
    ...[
      { version: 2 },
      { completedLabIds: [2] },
      { wrongQuizIds: null },
      { quizHistory: [null] },
      { quizHistory: [{ ...p.quizHistory[0], selectedIndex: -1 }] },
    ].map((x) => JSON.stringify({ ...p, ...x })),
  ])
    expect(importProgressJson(raw).ok).toBe(false)
})
it('normalizes SPSS numbers', () => {
  for (const [s, n] of Object.entries({
    '.003': 0.003,
    ' 0.05 ': 0.05,
    '０．０４２': 0.042,
    '−1.96': -1.96,
    'ー．５': -0.5,
    '－２': -2,
    '1,234.5': 1234.5,
    '１，２３４': 1234,
    '0': 0,
    '+2.': 2,
  }))
    expect(parseNumericAnswer(s)).toBe(n)
  for (const s of [
    '',
    ' ',
    'abc',
    'NaN',
    'Infinity',
    '0x10',
    '1.2.3',
    '--2',
    '1,2',
    '.',
    '12%',
    '9'.repeat(400),
  ])
    expect(parseNumericAnswer(s)).toBeNull()
  expect(checkNumericTolerance('.11', 0.1, 0.01)).toBe(true)
  expect(checkNumericTolerance('abc', 0, 1)).toBe(false)
  expect(checkNumericTolerance('.112', 0.1, 0.01)).toBe(false)
})
