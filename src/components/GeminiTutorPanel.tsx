import { useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { streamGeminiInteraction, type GeminiSettings } from '../lib/gemini'
import { GeminiContext } from './GeminiSettingsModal'

function inline(line: string) {
  return line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((s, i) =>
    s.startsWith('**') && s.length > 4 ? <strong key={i}>{s.slice(2, -2)}</strong> :
    s.startsWith('`') && s.endsWith('`') && s.length > 2 ? <code key={i}>{s.slice(1, -1)}</code> : s)
}

function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let bullets: ReactNode[] = []
  function flush() {
    if (bullets.length) blocks.push(<ul key={'list' + blocks.length}>{bullets}</ul>)
    bullets = []
  }
  text.split(/\r?\n/).forEach((line, i) => {
    const bullet = line.match(/^\s*[-*+]\s+(.+)/)
    if (bullet) return void bullets.push(<li key={i}>{inline(bullet[1])}</li>)
    flush()
    const heading = line.match(/^#{1,6}\s+(.+)/)
    if (heading) blocks.push(<h4 key={i}>{inline(heading[1])}</h4>)
    else if (line.trim()) blocks.push(<p key={i}>{inline(line)}</p>)
  })
  flush()
  return <>{blocks}</>
}

interface Props {
  label: string
  prompt: (note: string) => string
  lab?: boolean
}

export function GeminiTutorPanel(props: Props) {
  const { settings, open, revision } = useContext(GeminiContext)
  const [expanded, setExpanded] = useState(false)
  if (!settings.apiKey) return (
    <div className="ai-panel">
      <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{props.label}</button>
      {expanded && <p>填写自己的 Gemini Key 后即可使用。 <button onClick={open}>AI 设置</button></p>}
    </div>
  )
  return <Chat key={revision} {...props} settings={settings} />
}

interface Turn { question: string; answer: string; count: number }

function Chat({ settings, label, prompt, lab }: Props & { settings: GeminiSettings }) {
  const [expanded, setExpanded] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const previous = useRef<string | undefined>(undefined)
  const previousContext = useRef('')
  const request = useRef<AbortController | null>(null)
  const upload = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  function stop() {
    request.current?.abort()
    request.current = null
    setBusy(false)
    setError('已停止生成。')
  }

  function clear() {
    stop()
    previous.current = undefined
    previousContext.current = ''
    setTurns([])
    setDraft('')
    setImages([])
    setError('')
  }

  useEffect(() => () => {
    request.current?.abort()
    request.current = null
  }, [])

  async function attach(files: File[]) {
    if (reading || busy) return
    if (files.some(file => !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 4 * 1024 ** 2)) {
      setError('请选择 PNG、JPEG 或 WebP 图片，每张不超过 4 MB。')
      return
    }
    setReading(true)
    setError('')
    try {
      const urls = await Promise.all(files.map(file => new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })))
      setImages(old => [...old, ...urls])
    } catch {
      setError('读取截图失败，请重试。')
    } finally {
      setReading(false)
    }
  }

  async function send() {
    if (request.current || reading) return
    const controller = new AbortController()
    request.current = controller
    const note = draft.trim()
    const context = prompt('')
    const text = previous.current && previousContext.current === context
      ? note || '请继续分析截图。'
      : prompt(note)
    const question = note || (previous.current ? '请继续分析截图。' : label)
    setTurns(old => [...old, { question, count: images.length, answer: '' }])
    setError('')
    setBusy(true)
    try {
      const result = await streamGeminiInteraction({
        settings, text, images, previousInteractionId: previous.current, signal: controller.signal,
        onDelta(delta) {
          if (request.current !== controller) return
          setTurns(old => old.map((turn, i) =>
            i === old.length - 1 ? { ...turn, answer: turn.answer + delta } : turn))
        },
      })
      if (controller.signal.aborted) return
      previous.current = result.interactionId
      previousContext.current = context
      setDraft('')
      setImages([])
    } catch (err) {
      if (!controller.signal.aborted) setError((err as Error).message)
    } finally {
      if (request.current === controller) {
        request.current = null
        setBusy(false)
      }
    }
  }

  return (
    <div className="ai-panel">
      <button aria-expanded={expanded} onClick={() => {
        setExpanded(!expanded)
        if (!expanded && !lab && !turns.length) void send()
        else if (!expanded) requestAnimationFrame(() => box.current?.focus())
      }}>{label} {expanded ? '−' : '+'}</button>
      <div hidden={!expanded} onPaste={e => {
        const files = Array.from(e.clipboardData.files)
        if (files.length) {
          e.preventDefault()
          void attach(files)
        }
      }}>
        {turns.map(({ question, count, answer }, i) => (
          <div key={i} className="ai-turn">
            <strong>{question}{count > 0 && ' · 截图 ' + count + ' 张'}</strong>
            <Markdown text={answer} />
          </div>
        ))}
        <textarea ref={box} rows={3} value={draft} disabled={busy} aria-label="向 Gemini 提问"
          placeholder="输入问题，或在此按 Ctrl+V 粘贴截图" onChange={e => setDraft(e.target.value)} />
        <small>发送至 Google · PNG / JPEG / WebP，每张 ≤ 4 MB，请先遮盖个人信息。</small>
        <div className="ai-actions">
          {images.map((url, i) => (
            <button key={i} disabled={busy} onClick={() => setImages(images.filter((_, j) => i !== j))}>
              <img src={url} alt={'截图 ' + (i + 1)} /> 移除
            </button>
          ))}
        </div>
        {error && <p role="alert" className="bad">{error}</p>}
        <div className="ai-actions">
          <input hidden ref={upload} type="file" multiple accept="image/png,image/jpeg,image/webp"
            onChange={e => {
              void attach(Array.from(e.target.files ?? []))
              e.target.value = ''
            }} />
          <button disabled={busy || reading} onClick={() => upload.current?.click()}>上传截图</button>
          {busy ? <button onClick={stop}>停止生成</button> :
            <button className="primary" onClick={send}
              disabled={reading || (!!previous.current && !draft.trim() && !images.length)}>
              {previous.current ? '发送追问' : lab ? '开始诊断' : '重新解析'}
            </button>}
          <button disabled={reading} onClick={clear}>清空对话</button>
        </div>
      </div>
    </div>
  )
}
