import { useRef } from 'react'
import data from '../data/generated-spss-labs.json'
import type { UserProgress, SpssLabItem } from '../types/toukei'

export const labs = data as SpssLabItem[]
export type Navigate = (tab: 'lesson' | 'lab' | 'quiz' | 'tools' | 'words', id?: string) => void

export interface Study {
  progress: UserProgress
  update: (p: UserProgress) => void
  go: Navigate
  id: string
}

export const stages = ['数据基础与描述统计', '假设检验与相关', '回归与多变量分析']

export function Syllabus({
  items,
  id,
  done,
  select,
}: {
  items: { stage: number; titleZh: string; id: string }[]
  id: string
  done: string[]
  select: (id: string) => void
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const isWide = typeof window === 'undefined' ? true : window.innerWidth > 760

  function handleSelect(itemId: string) {
    select(itemId)
    if (typeof window !== 'undefined' && window.innerWidth <= 760 && detailsRef.current) {
      detailsRef.current.open = false
    }
  }

  return (
    <aside>
      <details ref={detailsRef} open={isWide}>
        <summary>
          目录　{done.length} / {items.length}
        </summary>
        {stages.map((name, i) => (
          <section key={name}>
            <h4>
              第 {i + 1} 阶　{name}
            </h4>
            {items.map(
              (item, j) =>
                item.stage === i + 1 && (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={item.id === id}
                    onClick={() => handleSelect(item.id)}
                  >
                    <span className={done.includes(item.id) ? 'good' : ''}>
                      {done.includes(item.id) ? '✓' : String(j + 1).padStart(2, '0')}
                    </span>
                    {item.titleZh}
                  </button>
                ),
            )}
          </section>
        ))}
      </details>
    </aside>
  )
}

export function Complete({
  field,
  label,
  id,
  progress,
  update,
}: Pick<Study, 'progress' | 'update' | 'id'> & {
  field: 'completedLessonIds' | 'completedLabIds'
  label: string
}) {
  const done = progress[field].includes(id)
  function toggle() {
    const next = done ? progress[field].filter((x) => x !== id) : [...progress[field], id]
    update({ ...progress, [field]: next })
  }
  return (
    <button
      type="button"
      className={done ? 'complete-done' : 'primary'}
      aria-pressed={done}
      title={done ? '再次点击可取消已完成状态' : undefined}
      onClick={toggle}
    >
      {done ? '✓ 已完成（点击取消）' : label}
    </button>
  )
}
