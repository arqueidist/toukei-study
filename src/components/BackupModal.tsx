import { useEffect, useRef, useState } from 'react'
import { importProgressJson, exportProgressJson } from '../lib/storage'
import type { UserProgress } from '../types/toukei'
export function BackupModal({
  progress,
  restore,
  close,
}: {
  progress: UserProgress
  restore: (p: UserProgress) => void
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState(''),
    [pending, setPending] = useState<UserProgress>()
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([exportProgressJson(progress)], { type: 'application/json' }),
    )
    a.download = 'toukei-progress.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <dialog ref={ref} onClose={close} aria-label="进度备份">
      <h2>进度备份</h2>
      <p>学习记录仅保存在当前浏览器。导入将替换现有进度。</p>
      <button onClick={download}>导出 JSON</button>
      <p>
        <label>
          导入 JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              setPending(undefined)
              setError('')
              if (!file) return
              try {
                const r = importProgressJson(await file.text())
                if (r.ok) setPending(r.data)
                else setError(r.error)
              } catch {
                setError('文件读取失败')
              }
            }}
          />
        </label>
      </p>
      <p role="alert">{error}</p>
      {pending && (
        <button className="primary" onClick={() => restore(pending)}>
          确认替换（{pending.quizHistory.length} 次答题）
        </button>
      )}
      <button onClick={close}>关闭</button>
    </dialog>
  )
}
