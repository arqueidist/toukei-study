import { useRef, useState } from 'react'
import { importProgressJson, exportProgressJson } from '../lib/storage'
import type { UserProgress } from '../types/toukei'
import { useModalDialog } from '../lib/useModalDialog'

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
  const [error, setError] = useState('')
  const [pending, setPending] = useState<UserProgress>()

  useModalDialog(ref)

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
    <dialog
      ref={ref}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={close}
      aria-labelledby="backup-modal-title"
    >
      <h2 id="backup-modal-title">进度备份</h2>
      <p>学习记录仅保存在当前浏览器，不含 Gemini API Key。导入将替换现有进度。</p>
      <div className="row">
        <button type="button" className="primary" onClick={download}>
          导出 JSON
        </button>
      </div>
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
      {error && (
        <p role="alert" className="bad">
          {error}
        </p>
      )}
      <div className="ai-actions">
        {pending && (
          <button type="button" className="primary" onClick={() => restore(pending)}>
            确认替换（{pending.completedLessonIds.length} 课 · {pending.quizHistory.length} 次答题
            {pending.fsrsCards && Object.keys(pending.fsrsCards).length > 0
              ? ` · ${Object.keys(pending.fsrsCards).length} 张 FSRS 卡片`
              : ''}
            ）
          </button>
        )}
        <button type="button" onClick={() => ref.current?.close()}>
          关闭
        </button>
      </div>
    </dialog>
  )
}
