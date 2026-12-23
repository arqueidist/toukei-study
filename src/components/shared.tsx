import data from '../data/generated-spss-labs.json'
import type { UserProgress, SpssLabItem } from '../types/toukei'
export const labs = data as SpssLabItem[]
export type Navigate = (tab: 'lesson' | 'lab' | 'quiz' | 'tools' | 'words', id: string) => void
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
  return (
    <aside>
      <details open={window.innerWidth > 760}>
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
                    aria-current={item.id === id}
                    onClick={() => select(item.id)}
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
  return (
    <button
      className={done ? 'good' : 'primary'}
      disabled={done}
      onClick={() => update({ ...progress, [field]: [...progress[field], id] })}
    >
      {done ? '✓ 已完成' : label}
    </button>
  )
}
