import { useEffect, useId, useRef, useState } from 'react'
import { LESSONS } from '../data/lessons'
import { GLOSSARY } from '../data/glossary'
import type { GlossaryEntry, WorkedExampleVariant } from '../types/toukei'
import { Complete, labs, Syllabus, type Navigate, type Study } from './shared'
import { Experiment } from './VisualizersView'

const glossaryMap = new Map<string, GlossaryEntry>(GLOSSARY.map((g) => [g.termJa, g]))
const pattern = new RegExp(
  '(「[^」]+」|' +
    GLOSSARY.map((g) => g.termJa.replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
      .sort((a, b) => b.length - a.length)
      .join('|') +
    ')',
  'g',
)

const related: Record<string, string> = {
  scales: 'descriptive',
  crosstab: 'descriptive',
  hypothesis: 't-test',
  cluster: 'factor',
}

function WorkedExampleBox({
  variants,
  renderText,
}: {
  variants: WorkedExampleVariant[]
  renderText: (s: string) => React.ReactNode
}) {
  const [variantIdx, setVariantIdx] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [revealed, setRevealed] = useState(0)

  const current = variants[variantIdx] ?? variants[0]
  const totalSteps = current.steps.length
  const allShown = revealed >= totalSteps

  function switchVariant() {
    setVariantIdx((i) => (i + 1) % variants.length)
    setShowHint(false)
    setRevealed(0)
  }

  return (
    <section className="example-card" aria-label="手算例题与分步解析">
      <div className="example-head">
        <div>
          <span className="pill">
            手算例题 {variantIdx + 1}/{variants.length}
          </span>
          <h3>{current.labelZh}</h3>
        </div>
        {variants.length > 1 && (
          <button type="button" onClick={switchVariant}>
            换一组数字再来一题
          </button>
        )}
      </div>

      <p>{renderText(current.scenarioZh)}</p>

      {current.dataTable && (
        <div className="scroll">
          <table className="mini-table">
            <thead>
              <tr>
                {current.dataTable.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {current.dataTable.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="row example-controls">
        <button type="button" aria-pressed={showHint} onClick={() => setShowHint((v) => !v)}>
          {showHint ? '隐藏解题提示' : '看解题提示'}
        </button>
        {!allShown && (
          <button
            type="button"
            className="primary"
            onClick={() => setRevealed((n) => Math.min(totalSteps, n + 1))}
          >
            {revealed === 0 ? '分步看答案（第 1 步）' : `显示第 ${revealed + 1} 步`}
          </button>
        )}
        <button type="button" onClick={() => setRevealed(allShown ? 0 : totalSteps)}>
          {allShown ? '收起全部答案' : '一键展开全部步骤'}
        </button>
      </div>

      {showHint && (
        <p className="hint-box">
          <strong>思路提示：</strong>
          {renderText(current.hintZh)}
        </p>
      )}

      {revealed > 0 && (
        <ol className="step-list">
          {current.steps.slice(0, revealed).map((step, idx) => (
            <li key={step.labelZh}>
              <div className="step-title">
                <span className="step-num">步骤 {idx + 1}</span>
                <strong>{renderText(step.labelZh)}</strong>
              </div>
              <p className="step-calc">{renderText(step.calcZh)}</p>
              <small className="step-why">为什么这么算：{renderText(step.whyZh)}</small>
            </li>
          ))}
        </ol>
      )}

      {allShown && (
        <div className="answer-box">
          <strong>参考结论：</strong>
          {renderText(current.answerZh)}
        </div>
      )}
    </section>
  )
}

export function LessonView(props: Study) {
  const { id, progress, go } = props
  const lessonIdx = Math.max(
    0,
    LESSONS.findIndex((x) => x.id === id),
  )
  const l = LESSONS[lessonIdx] ?? LESSONS[0]
  const prevLesson = lessonIdx > 0 ? LESSONS[lessonIdx - 1] : null
  const nextLesson = lessonIdx < LESSONS.length - 1 ? LESSONS[lessonIdx + 1] : null
  const matches = labs.filter((x) => x.lessonId === (related[l.id] ?? l.id))

  const [activeTerm, setActiveTerm] = useState<GlossaryEntry | null>(null)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [forceFallback, setForceFallback] = useState(false)
  const popoverId = useId()
  const popoverRef = useRef<HTMLDivElement>(null)
  const hasNativePopover =
    !forceFallback &&
    typeof HTMLElement !== 'undefined' &&
    Object.hasOwn(HTMLElement.prototype, 'popover')

  useEffect(() => {
    const el = popoverRef.current
    if (!el || !hasNativePopover) return
    const onToggle = (e: Event) => {
      const te = e as ToggleEvent
      setPopoverOpen(te.newState === 'open')
    }
    el.addEventListener('toggle', onToggle)
    return () => el.removeEventListener('toggle', onToggle)
  }, [hasNativePopover])

  useEffect(() => {
    if (hasNativePopover || !popoverOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPopoverOpen(false)
    }
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (!target) return
      if (popoverRef.current?.contains(target) || target.closest('.term-chip')) return
      setPopoverOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [hasNativePopover, popoverOpen])

  function openTerm(entry: GlossaryEntry, trigger: HTMLButtonElement) {
    setActiveTerm(entry)
    const el = popoverRef.current
    if (el && hasNativePopover && typeof el.showPopover === 'function') {
      try {
        if (el.matches(':popover-open')) el.hidePopover()
        ;(
          el as HTMLElement & { showPopover: (opts?: { source?: HTMLElement }) => void }
        ).showPopover({
          source: trigger,
        })
        setPopoverOpen(true)
        return
      } catch {
        setForceFallback(true)
      }
    }
    setPopoverOpen(true)
  }

  function closeTerm() {
    const el = popoverRef.current
    if (el && hasNativePopover && el.matches(':popover-open')) {
      el.hidePopover()
    }
    setPopoverOpen(false)
  }

  function terms(s: string) {
    return s.split(pattern).map((v, i) => {
      if (i % 2 === 0) return v
      const entry = glossaryMap.get(v)
      if (!entry) {
        return (
          <mark key={i} lang="ja">
            {v}
          </mark>
        )
      }
      return (
        <button
          key={i}
          type="button"
          className="term-chip"
          lang="ja"
          aria-expanded={popoverOpen && activeTerm?.id === entry.id}
          aria-controls={popoverId}
          title={`${entry.termZh}（点击查看速查卡）`}
          onClick={(e) => openTerm(entry, e.currentTarget)}
        >
          {v}
        </button>
      )
    })
  }

  const jumpToGlossary: Navigate = go

  return (
    <div className="desk">
      <Syllabus
        items={LESSONS}
        id={l.id}
        done={progress.completedLessonIds}
        select={(v) => go('lesson', v)}
      />
      <article>
        <small>
          第 {l.stage} 阶　/　课程 {lessonIdx + 1} / {LESSONS.length}　/　{l.titleJa}
        </small>
        <h1>{l.titleZh}</h1>

        <section className="concept-card" aria-label="概念速览">
          <div className="concept-block">
            <span className="pill">① {l.titleZh}是什么？</span>
            <p className="lead">{terms(l.whatIsZh)}</p>
            <p className="analogy">
              <strong>生活类比：</strong>
              {terms(l.analogyZh)}
            </p>
          </div>

          <div className="concept-block">
            <span className="pill">② 什么时候用它？</span>
            <ul className="compact-list">
              {l.whenToUseZh.map((item) => (
                <li key={item}>{terms(item)}</li>
              ))}
            </ul>
          </div>

          <div className="concept-block">
            <span className="pill">③ 核心公式与符号翻译</span>
            <div className="formula-expr">{l.formula.expr}</div>
            <dl className="symbol-grid">
              {l.formula.symbols.map((sym) => (
                <div key={sym.symbol} className="symbol-item">
                  <dt>{sym.symbol}</dt>
                  <dd>{terms(sym.meaningZh)}</dd>
                </div>
              ))}
            </dl>
            {l.formula.noteZh && <small className="formula-note">{terms(l.formula.noteZh)}</small>}
          </div>
          <small className="term-hint">提示：点击文中带虚线的日文术语，可就地弹出中日速查卡。</small>
        </section>

        {l.sections.map((s) => (
          <section key={s.headingZh}>
            <h2>{s.headingZh}</h2>
            <p>{terms(s.bodyZh)}</p>
          </section>
        ))}

        <h2>手算例题与分步答案</h2>
        <WorkedExampleBox key={l.id} variants={l.workedExamples} renderText={terms} />

        {l.visualizer && <Experiment name={l.visualizer} go={go} />}

        <h2>看表指南</h2>
        <p>{terms(l.readingGuideZh)}</p>
        {matches[0]?.versionDiffNoteZh && (
          <p className="note">SPSS 26 / 27+　{matches[0].versionDiffNoteZh}</p>
        )}

        <h2>易混概念对比</h2>
        <div className="scroll">
          <table className="confusion-table">
            <thead>
              <tr>
                <th>易混对象</th>
                <th>区分抓手</th>
                <th>一句话分清</th>
              </tr>
            </thead>
            <tbody>
              {l.confusions.map((c) => (
                <tr key={c.left}>
                  <td>
                    <strong>{terms(c.left)}</strong>
                  </td>
                  <td>{c.right}</td>
                  <td>{terms(c.diffZh)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>常见误区</h2>
        <ul>
          {l.pitfallsZh.map((p) => (
            <li key={p}>{terms(p)}</li>
          ))}
        </ul>

        <h2>方法选择提示</h2>
        <p>{terms(l.methodTipZh)}</p>
        <div className="row">
          <Complete {...props} id={l.id} label="标记本课已完成" field="completedLessonIds" />
          <button type="button" onClick={() => go('tools', 'advisor')}>
            打开方法选择决策树
          </button>
          <button type="button" onClick={() => go('quiz', l.id)}>
            日语读表刷题
          </button>
          {matches.map((m) => (
            <button type="button" key={m.id} onClick={() => go('lab', m.id)}>
              SPSS · {m.titleZh}
            </button>
          ))}
        </div>

        <nav className="pager" aria-label="课程翻页">
          {prevLesson ? (
            <button type="button" onClick={() => go('lesson', prevLesson.id)}>
              ← 上一课：{prevLesson.titleZh}
            </button>
          ) : (
            <span />
          )}
          {nextLesson && (
            <button type="button" className="primary" onClick={() => go('lesson', nextLesson.id)}>
              下一课：{nextLesson.titleZh} →
            </button>
          )}
        </nav>

        <div
          id={popoverId}
          ref={popoverRef}
          {...(hasNativePopover ? { popover: 'auto' as const } : {})}
          className={`term-popover${!hasNativePopover && popoverOpen ? ' is-open' : ''}`}
          role="dialog"
          aria-label="术语速查卡"
        >
          {activeTerm && (
            <>
              <div className="term-popover-head">
                <div>
                  <strong lang="ja">{activeTerm.termJa}</strong>
                  <small>
                    {activeTerm.reading}
                    {activeTerm.abbr ? ` · ${activeTerm.abbr}` : ''}
                  </small>
                </div>
                <button type="button" className="term-close" onClick={closeTerm} aria-label="关闭">
                  ×
                </button>
              </div>
              <p className="term-zh">{activeTerm.termZh}</p>
              <p className="term-desc">{activeTerm.explanationZh}</p>
              <small className="term-spss">SPSS：{activeTerm.spssLabel}</small>
              <div className="row term-popover-actions">
                <button
                  type="button"
                  onClick={() => {
                    closeTerm()
                    jumpToGlossary('words', activeTerm.termJa)
                  }}
                >
                  在术语大全中查看
                </button>
              </div>
            </>
          )}
        </div>
      </article>
    </div>
  )
}
