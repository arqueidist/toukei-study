import { useEffect, useRef, useState } from 'react'
import {
  clearGeminiSettings,
  loadGeminiSettings,
  models,
  saveGeminiSettings,
  testGeminiConnection,
  type GeminiSettings,
} from '../lib/gemini'
import { useModalDialog } from '../lib/useModalDialog'

export function GeminiSettingsModal({
  settings,
  close,
}: {
  settings: GeminiSettings
  close: (saved?: GeminiSettings) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const closedRef = useRef(false)
  const [draft, setDraft] = useState(settings)
  const [visible, setVisible] = useState(false)
  const [status, setStatus] = useState('')
  const [testing, setTesting] = useState(false)

  useModalDialog(dialog)

  useEffect(() => () => request.current?.abort(), [])

  function finish(saved?: GeminiSettings) {
    if (closedRef.current) return
    closedRef.current = true
    request.current?.abort()
    if (dialog.current?.open) dialog.current.close()
    close(saved)
  }

  function persist(clear: boolean) {
    try {
      if (clear) clearGeminiSettings()
      else saveGeminiSettings(draft)
      finish(loadGeminiSettings())
    } catch {
      setStatus('浏览器禁止了本地存储，无法更改设置。')
    }
  }

  async function test() {
    request.current?.abort()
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
    <dialog
      ref={dialog}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="ai-settings-title"
      className="ai-settings"
      onClose={() => finish()}
    >
      <h2 id="ai-settings-title">AI 设置</h2>
      <p>Key 仅保存在本机浏览器的本地存储中，进度备份永不包含 Key。请在私人设备上使用。</p>
      <p>
        测试和提问会使用 Key 连接 Google，可能消耗额度。提问时会发送相关学习内容和所附截图，请先遮盖隐私信息。
      </p>
      <label htmlFor="gemini-key">Gemini API Key</label>
      <div className="ai-actions">
        <input
          id="gemini-key"
          type={visible ? 'text' : 'password'}
          autoComplete="off"
          value={draft.apiKey}
          disabled={testing}
          onChange={(e) => {
            setDraft({ ...draft, apiKey: e.target.value })
            setStatus('')
          }}
        />
        <button type="button" onClick={() => setVisible(!visible)}>
          {visible ? '隐藏' : '显示'}
        </button>
      </div>
      <label>
        模型
        <select
          disabled={testing}
          value={draft.model}
          onChange={(e) => {
            setDraft({ ...draft, model: e.target.value as GeminiSettings['model'] })
            setStatus('')
          }}
        >
          {Object.entries(models).map(([id, label]) => (
            <option key={id} value={id}>
              {id} · {label}
            </option>
          ))}
        </select>
      </label>
      {status && <p role="status">{status}</p>}
      <div className="ai-actions">
        <button type="button" disabled={testing || !draft.apiKey.trim()} onClick={test}>
          测试连接
        </button>
        <button type="button" onClick={() => persist(true)}>
          清除 Key
        </button>
        <button type="button" onClick={() => finish()}>
          取消
        </button>
        <button
          type="button"
          className="primary"
          disabled={testing || !draft.apiKey.trim()}
          onClick={() => persist(false)}
        >
          保存
        </button>
      </div>
    </dialog>
  )
}
