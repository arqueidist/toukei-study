import { afterEach, expect, it, vi } from 'vitest'
import { QUIZZES } from '../src/data/quizzes'
import { LESSONS } from '../src/data/lessons'
import { labs } from '../src/components/shared'
import { exportProgressJson, loadProgress } from '../src/lib/storage'
import {
  buildLabTutorPrompt, buildQuizTutorPrompt, buildReviewReportPrompt,
  clearGeminiSettings, loadGeminiSettings, saveGeminiSettings, streamGeminiInteraction,
  stripDataUrlPrefix, testGeminiConnection,
} from '../src/lib/gemini'

const create = vi.hoisted(() => vi.fn())
vi.mock('@google/genai', () => ({
  GoogleGenAI: class { interactions = { create } },
}))
const settings = { apiKey: 'fake-test-secret', model: 'gemini-4-neon' } as const

afterEach(() => {
  vi.unstubAllGlobals()
  create.mockReset()
})

it('keeps Gemini credentials separate from progress and clears only settings', () => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k),
    setItem: (k: string, v: string) => data.set(k, v),
    removeItem: (k: string) => data.delete(k),
  })
  const initial = loadProgress()
  initial.completedLessonIds.push(LESSONS[0].id)
  data.set('toukei-study.progress', exportProgressJson(initial))
  saveGeminiSettings(settings)
  expect(data.has('toukei-study-gemini-settings-v1')).toBe(true)
  expect(loadGeminiSettings()).toEqual(settings)
  expect(exportProgressJson(loadProgress())).not.toContain(settings.apiKey)
  const withExtraFields = { ...initial, settings, apiKey: settings.apiKey }
  expect(JSON.parse(exportProgressJson(withExtraFields))).toEqual(initial)
  clearGeminiSettings()
  expect(loadGeminiSettings()).toEqual({ apiKey: '', model: 'gemini-4-hydrogen' })
  expect(loadProgress()).toEqual(initial)
})

it.each(['png', 'jpeg', 'webp'])('strips %s without changing base64', format => {
  expect(stripDataUrlPrefix('data:image/' + format + ';base64,A+/=')).toBe('A+/=')
  expect(stripDataUrlPrefix('A+/=')).toBe('A+/=')
})

it('grounds tutoring in Japanese tables, learner answers and current mistakes', () => {
  const quiz = QUIZZES.find(q => q.table)!
  const index = (quiz.correctIndex + 1) % quiz.optionsJa.length
  const prompt = buildQuizTutorPrompt(quiz, index, false)
  expect(prompt).toContain(quiz.table!.titleJa)
  expect(prompt).toContain('我的作答：' + quiz.optionsJa[index] + '（错误）')
  const lab = buildLabTutorPrompt(labs[0], ['.007'], [false], '看哪列')
  for (const part of [labs[0].expectedTables[0].titleJa, labs[0].csvFilename, '.007', '看哪列', '[false]'])
    expect(lab).toContain(part)
  const progress = loadProgress()
  progress.wrongQuizIds = [quiz.id]
  progress.quizHistory = [{ quizId: quiz.id, selectedIndex: index, correct: false, timestamp: 1 }]
  const review = buildReviewReportPrompt(progress, LESSONS, QUIZZES, labs)
  expect(review).toContain(quiz.stemJa)
  expect(review).toContain(JSON.stringify({ answer: quiz.optionsJa[index] }).slice(1, -1))
  expect(review).not.toContain(QUIZZES.find(q => q.id !== quiz.id)!.stemJa)
  for (const p of [prompt, lab, review])
    for (const term of ['中文', '日语', 'SPSS 26', '27+']) expect(p).toContain(term)
})

it('streams text, sends images and repeats instructions on follow-up', async () => {
  create.mockResolvedValue([
    { event_type: 'interaction.created', interaction: { id: 'start' } },
    { event_type: 'step.delta', delta: { type: 'text', text: '答' } },
    { event_type: 'step.delta', delta: { type: 'text', text: '案' } },
    { event_type: 'interaction.completed', interaction: { id: 'end' } },
  ])
  const onDelta = vi.fn()
  const req = { settings, text: '问题', onDelta }
  const result = await streamGeminiInteraction({ ...req, images: ['data:image/png;base64,YQ=='] })
  expect(result).toEqual({ text: '答案', interactionId: 'end' })
  expect(onDelta.mock.calls).toEqual([['答'], ['案']])
  const first = create.mock.calls[0][0]
  expect(first).not.toHaveProperty('previous_interaction_id')
  expect(first.input[1]).toEqual({ type: 'image', mime_type: 'image/png', data: 'YQ==' })
  await streamGeminiInteraction({ ...req, previousInteractionId: result.interactionId })
  expect(create.mock.calls[1][0]).toMatchObject({
    stream: true, previous_interaction_id: 'end', system_instruction: first.system_instruction,
  })
})

it.each([401, 403, 429])('sanitizes SDK errors (%i)', async status => {
  create.mockRejectedValue({ statusCode: status, message: settings.apiKey })
  await expect(testGeminiConnection(settings)).rejects.toThrow(status === 429 ? /额度/ : /权限/)
})

it('handles offline, absent key and cancellation', async () => {
  await expect(testGeminiConnection({ ...settings, apiKey: '' })).rejects.toThrow(/填写/)
  await expect(testGeminiConnection(settings, AbortSignal.abort())).rejects.toThrow(/停止/)
  expect(create).not.toHaveBeenCalled()
  create.mockRejectedValue(new TypeError('Failed to fetch'))
  await expect(testGeminiConnection(settings)).rejects.toThrow(/网络/)
})
