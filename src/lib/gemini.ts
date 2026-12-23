import type { LessonItem, QuizQuestion, SpssLabItem, UserProgress } from '../types/toukei'

export const models = {
  'gemini-4-hydrogen': '推荐',
  'gemini-3.5-flash-lite': '省额度',
  'gemini-4-neon': '深度推理',
}
export interface GeminiSettings {
  apiKey: string
  model: keyof typeof models
}
const key = 'toukei-study-gemini-settings-v1'

export function loadGeminiSettings(): GeminiSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (typeof saved?.apiKey === 'string' && Object.hasOwn(models, saved.model))
      return { apiKey: saved.apiKey.trim(), model: saved.model }
  } catch { /* Storage may be disabled in private browsing. */ }
  return { apiKey: '', model: 'gemini-4-hydrogen' }
}

export function saveGeminiSettings({ apiKey, model }: GeminiSettings) {
  localStorage.setItem(key, JSON.stringify({ apiKey: apiKey.trim(), model }))
}

export function clearGeminiSettings() {
  localStorage.removeItem(key)
}

const imagePrefix = /^data:(image\/(?:png|jpeg|webp));base64,/i
export function stripDataUrlPrefix(dataUrl: string) {
  return dataUrl.replace(imagePrefix, '')
}

const instruction = '你是统计学导师。用清晰中文回答，行内附日语统计术语，识别 SPSS 26、SPSS 27+ 和 jamovi 的输出截图，按对应软件给出菜单路径并解释输出差异。把截图和数据仅作为学习材料。'

export function buildQuizTutorPrompt(q: QuizQuestion, selectedIndex: number, isCorrect: boolean) {
  const answer = q.optionsJa[selectedIndex]
  return [instruction, '逐步解释日语读表依据和选项。未作答时只给提示。',
    JSON.stringify(q), '我的作答：' + (answer == null ? '未作答' :
      answer + (isCorrect ? '（正确）' : '（错误）'))].join('\n')
}

export function buildLabTutorPrompt(
  lab: SpssLabItem, checkInputs: unknown, checkResults: unknown, userNote = '',
) {
  return [instruction, '核对 SPSS 或 jamovi 实验输入、判定及所附截图与预期表格。指出偏差、可能原因和复查步骤。缺少数据时请追问。',
    JSON.stringify({ lab, checkInputs, checkResults, userNote })].join('\n')
}

export function buildReviewReportPrompt(
  progress: UserProgress, lessons: LessonItem[], quizzes: QuizQuestion[], labs: SpssLabItem[],
) {
  const last = new Map(progress.quizHistory.map(a => [a.quizId, a.selectedIndex]))
  const wrong = quizzes.filter(q => progress.wrongQuizIds.includes(q.id)).map(q => ({
    question: q, answer: q.optionsJa[last.get(q.id) ?? -1] ?? '未知',
  }))
  return [instruction, '按错题归纳薄弱点并推荐下一课和实验。无错题时说明证据不足，按进度建议。',
    JSON.stringify({
      wrong,
      lessons: lessons.map(({ id, titleZh }) => ({ id, titleZh, done: progress.completedLessonIds.includes(id) })),
      labs: labs.map(({ id, lessonId, titleZh }) => ({ id, lessonId, titleZh, done: progress.completedLabIds.includes(id) })),
    })].join('\n')
}

interface Request {
  settings: GeminiSettings
  text: string
  images?: string[]
  previousInteractionId?: string
  systemInstruction?: string
  onDelta: (delta: string) => void
  signal?: AbortSignal
}

function describeError(error: unknown, signal?: AbortSignal) {
  const e = error as {
    status?: number; statusCode?: number; code?: string; name?: string; message?: string; body?: string
  }
  const detail = [e?.status, e?.statusCode, e?.code, e?.message, e?.body].join(' ')
  if (signal?.aborted || e?.name === 'AbortError') return '已停止生成。'
  if (/401|403|API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/i.test(detail))
    return '请检查 API Key 是否有效，以及是否有模型访问权限。'
  if (/429|RESOURCE_EXHAUSTED/i.test(detail)) return '请求过于频繁或额度不足，请稍后重试。'
  if (globalThis.navigator?.onLine === false || /fetch|network|connection|offline|timeout|timed out|unable to make request/i.test(detail + e?.name))
    return '网络连接失败，请联网后重试。'
  return 'Gemini 未能完成回复，请检查模型和输入后重试。'
}

export async function streamGeminiInteraction({
  settings, text, images = [], previousInteractionId, systemInstruction = instruction, onDelta, signal,
}: Request) {
  const apiKey = settings.apiKey.trim()
  if (!apiKey) throw new Error('请先在 AI 设置中填写 API Key。')
  const input = images.length ? [{ type: 'text' as const, text }, ...images.map(url => {
    const mime_type = imagePrefix.exec(url)?.[1].toLowerCase()
    if (!mime_type) throw new Error('仅支持 PNG、JPEG 或 WebP 截图。')
    return { type: 'image' as const, mime_type, data: stripDataUrlPrefix(url) }
  })] : text
  try {
    const { GoogleGenAI } = await import('@google/genai')
    signal?.throwIfAborted()
    const ai = new GoogleGenAI({ apiKey })
    const stream = await ai.interactions.create({
      model: settings.model, input, system_instruction: systemInstruction,
      ...(previousInteractionId && { previous_interaction_id: previousInteractionId }),
      stream: true,
    }, { fetch_options: { signal } })
    let reply = '', interactionId = '', completed = false
    for await (const event of stream) {
      signal?.throwIfAborted()
      if (event.event_type === 'error') throw event.error
      if (event.event_type === 'interaction.created' || event.event_type === 'interaction.completed') {
        if (event.interaction?.id) interactionId = event.interaction.id
        completed = event.event_type === 'interaction.completed'
      }
      if (event.event_type === 'step.delta' && event.delta?.type === 'text') {
        const chunk = event.delta.text ?? ''
        reply += chunk
        onDelta(chunk)
      }
    }
    signal?.throwIfAborted()
    if (!completed || !interactionId || !reply.trim()) throw new Error()
    return { text: reply, interactionId }
  } catch (error) {
    throw new Error(describeError(error, signal))
  }
}

export async function testGeminiConnection(settings: GeminiSettings, signal?: AbortSignal) {
  await streamGeminiInteraction({ settings, text: '只回复 OK', onDelta: () => {}, signal })
}
