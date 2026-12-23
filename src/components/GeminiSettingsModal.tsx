import { createContext, useEffect, useRef, useState } from 'react'
import {
  clearGeminiSettings, loadGeminiSettings, models, saveGeminiSettings,
  testGeminiConnection, type GeminiSettings,
} from '../lib/gemini'

export const GeminiContext = createContext({
  revision: 0,
  settings: { apiKey: '', model: 'gemini-4-hydrogen' } as GeminiSettings,
  open: () => {},
})

export function GeminiSettingsModal({ settings, close }: {
  settings: GeminiSettings
  close: (saved?: GeminiSettings) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const [draft, setDraft] = useState(settings)
  const [visible, setVisible] = useState(false)
  const [status, setStatus] = useState('')
  const [testing, setTesting] = useState(false)
  useEffect(() => {
    dialog.current?.showModal()
    return () => request.current?.abort()
  }, [])

  function persist(clear: boolean) {
    try {
      if (clear) clearGeminiSettings()
      else saveGeminiSettings(draft)
      close(loadGeminiSettings())
    } catch {
      setStatus('浏览器禁止了本地存储，无法更改设置。')
    }
  }

  async function test() {
    const controller = new AbortController()
    request.current = controller
    setTesting(true)
    setStatus('正在连接…')
    try {
      await testGeminiConnection(draft, controller.signal)
      setStatus('连接成功。点击保存即可使用。')
    } catch (error) {
      setStatus((error as Error).message)
    } finally {
      setTesting(false)
    }
  }

  return (
    <dialog ref={dialog} aria-label="AI 设置" className="ai-settings" onCancel={() => close()}>
      <h2>AI 设置</h2>
      <p>Key 仅保存在本机浏览器的本地存储中，进度备份永不包含 Key。请在私人设备上使用。</p>
      <p>测试和提问会使用 Key 连接 Google，可能消耗额度。提问时会发送相关学习内容和所附截图，请先遮盖隐私信息。</p>
      <label htmlFor="gemini-key">Gemini API Key</label>
      <div className="ai-actions">
        <input id="gemini-key" type={visible ? 'text' : 'password'} autoComplete="off"
          value={draft.apiKey} disabled={testing} onChange={e => {
            setDraft({ ...draft, apiKey: e.target.value })
            setStatus('')
          }} />
        <button onClick={() => setVisible(!visible)}>{visible ? '隐藏' : '显示'}</button>
      </div>
      <label>模型
        <select disabled={testing} value={draft.model} onChange={e => {
          setDraft({ ...draft, model: e.target.value as GeminiSettings['model'] })
          setStatus('')
        }}>
          {Object.entries(models).map(([id, label]) =>
            <option key={id} value={id}>{id} · {label}</option>)}
        </select>
      </label>
      <p role="status">{status}</p>
      <div className="ai-actions">
        <button disabled={testing || !draft.apiKey.trim()} onClick={test}>测试连接</button>
        <button onClick={() => persist(true)}>清除 Key</button>
        <button onClick={() => close()}>取消</button>
        <button className="primary" disabled={testing || !draft.apiKey.trim()}
          onClick={() => persist(false)}>保存</button>
      </div>
    </dialog>
  )
}
