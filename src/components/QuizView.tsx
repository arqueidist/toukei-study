import { useEffect, useMemo, useState } from 'react'
import { QUIZZES } from '../data/quizzes'
import { LESSONS } from '../data/lessons'
import type { QuizQuestion } from '../types/toukei'
import { labs, type Study } from './shared'
import { buildQuizTutorPrompt, buildReviewReportPrompt } from '../lib/gemini'
import { GeminiTutorPanel } from './GeminiTutorPanel'
import { SpssTable } from './SpssTable'

export function Choices({
  options,
  value,
  choose,
  locked = false,
  correctIndex,
  revealed = false,
}: {
  options: string[]
  value: number
  choose: (v: number) => void
  locked?: boolean
  correctIndex?: number
  revealed?: boolean
}) {
  return (
    <div lang="ja">
      {options.map((o, i) => {
        const stateClass =
          revealed && correctIndex !== undefined
            ? i === correctIndex
              ? ' choice-correct'
              : i === value
                ? ' choice-wrong'
                : ''
            : ''
        return (
          <button
            type="button"
            className={'choice' + stateClass}
            key={i}
            disabled={locked}
            aria-pressed={value === i}
            onClick={() => choose(i)}
          >
            {i + 1}． {o}
          </button>
        )
      })}
    </div>
  )
}

function Question({
  q,
  isLast,
  answer,
  next,
}: {
  q: QuizQuestion
  isLast: boolean
  answer: (i: number) => void
  next: () => void
}) {
  const [pick, setPick] = useState(-1)
  const [done, setDone] = useState(false)
  const [hint, setHint] = useState(false)
  const [show, setShow] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return
      if (target?.isContentEditable) return
      if (document.querySelector('dialog[open]')) return

      if (!done && /^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1
        if (idx < q.optionsJa.length) {
          e.preventDefault()
          setPick(idx)
        }
        return
      }
      if (e.key === 'Enter' && target?.tagName !== 'BUTTON') {
        if (!done && pick >= 0) {
          e.preventDefault()
          answer(pick)
          setDone(true)
          setShow(true)
        } else if (done) {
          e.preventDefault()
          next()
        }
        return
      }
      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault()
        setHint((v) => !v)
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault()
        setShow((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [done, pick, q.optionsJa.length, answer, next])

  return (
    <>
      <h2 lang="ja">{q.stemJa}</h2>
      {q.table && <SpssTable spec={q.table} japaneseOnly />}
      <Choices
        options={q.optionsJa}
        value={pick}
        choose={setPick}
        locked={done}
        correctIndex={q.correctIndex}
        revealed={done}
      />
      <div className="row">
        <button
          type="button"
          className="primary"
          disabled={pick < 0 || done}
          onClick={() => {
            answer(pick)
            setDone(true)
            setShow(true)
          }}
        >
          解答する
        </button>
        <button type="button" aria-expanded={hint} onClick={() => setHint(!hint)}>
          💡 中文提示 (H)
        </button>
        <button type="button" aria-expanded={show} onClick={() => setShow(!show)}>
          📖 中文详解 (E)
        </button>
        <button type="button" onClick={next}>
          {isLast ? '查看本轮总结 →' : '次の問題 →'}
        </button>
      </div>
      <small className="kbd-hint">快捷键：数字键 1–{q.optionsJa.length} 选答案 · Enter 提交/下一题 · H 提示 · E 详解</small>
      {hint && <p className="note">{q.hintZh}</p>}
      {done && (
        <strong role="status" className={pick === q.correctIndex ? 'good' : 'bad'}>
          {pick === q.correctIndex ? '✓ 正解' : '✕ 不正解'}
        </strong>
      )}
      {show && (
        <p className="explain-box">
          <strong>
            正解　{q.correctIndex + 1}．{q.optionsJa[q.correctIndex]}
          </strong>
          <br />
          {q.explanationZh}
        </p>
      )}
      <GeminiTutorPanel
        key={q.id + ':' + pick}
        label="让 Gemini 解析我的作答"
        prompt={(note) => buildQuizTutorPrompt(q, pick, pick === q.correctIndex) + '\n' + note}
      />
    </>
  )
}

export function QuizView({ id, progress, update }: Study) {
  const [stage, setStage] = useState(0)
  const [lesson, setLesson] = useState(() => (LESSONS.some((l) => l.id === id) ? id : ''))
  const [mode, setMode] = useState(0)
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [roundWrongIds, setRoundWrongIds] = useState<string[]>([])
  const [roundCorrect, setRoundCorrect] = useState(0)
  const [roundAnswered, setRoundAnswered] = useState(0)
  const [customIds, setCustomIds] = useState<string[] | null>(null)
  // Freeze membership for a practice round so submitting never replaces feedback.
  const [snapshot, setSnapshot] = useState(progress)
  const [round, setRound] = useState(0)

  function startRound(nextCustomIds: string[] | null = null) {
    setIndex(0)
    setFinished(false)
    setRoundWrongIds([])
    setRoundCorrect(0)
    setRoundAnswered(0)
    setCustomIds(nextCustomIds)
    setSnapshot(progress)
    setRound((r) => r + 1)
  }

  const baseList = useMemo(
    () =>
      QUIZZES.filter(
        (q) => (!stage || stage === q.stage) && (!lesson || lesson === q.lessonId),
      ),
    [stage, lesson],
  )

  const answeredSet = useMemo(
    () => new Set(snapshot.quizHistory.map((a) => a.quizId)),
    [snapshot.quizHistory],
  )

  const liveAnsweredSet = useMemo(
    () => new Set(progress.quizHistory.map((a) => a.quizId)),
    [progress.quizHistory],
  )

  const modeCounts = useMemo(
    () => [
      baseList.length,
      baseList.filter((q) => progress.wrongQuizIds.includes(q.id)).length,
      baseList.filter((q) => !liveAnsweredSet.has(q.id)).length,
    ],
    [baseList, progress.wrongQuizIds, liveAnsweredSet],
  )

  const list = useMemo(() => {
    if (customIds) {
      const set = new Set(customIds)
      return QUIZZES.filter((q) => set.has(q.id))
    }
    return baseList.filter((q) =>
      mode === 1
        ? snapshot.wrongQuizIds.includes(q.id)
        : mode === 2
          ? !answeredSet.has(q.id)
          : true,
    )
  }, [customIds, baseList, mode, snapshot.wrongQuizIds, answeredSet])

  const stageStats = useMemo(
    () =>
      [1, 2, 3].map((i) => {
        const ids = new Set(QUIZZES.filter((q) => q.stage === i).map((q) => q.id))
        const history = progress.quizHistory.filter((a) => ids.has(a.quizId))
        const rate = history.length
          ? Math.round((100 * history.filter((a) => a.correct).length) / history.length) + '%'
          : '—'
        return { stage: i, rate, count: history.length }
      }),
    [progress.quizHistory],
  )

  const q = list[index]

  function answer(selectedIndex: number) {
    if (!q) return
    const correct = selectedIndex === q.correctIndex
    setRoundAnswered((n) => n + 1)
    if (correct) setRoundCorrect((n) => n + 1)
    else setRoundWrongIds((ids) => (ids.includes(q.id) ? ids : [...ids, q.id]))

    const wrong = progress.wrongQuizIds.filter((k) => k !== q.id)
    update({
      ...progress,
      wrongQuizIds: correct ? wrong : [...wrong, q.id],
      quizHistory: [
        ...progress.quizHistory,
        { quizId: q.id, selectedIndex, correct, timestamp: Date.now() },
      ],
    })
  }

  return (
    <article>
      <h1>日语读表刷题</h1>
      <GeminiTutorPanel
        label="生成错题本 AI 复盘"
        prompt={(note) => buildReviewReportPrompt(progress, LESSONS, QUIZZES, labs) + '\n' + note}
      />
      <div className="row">
        {stageStats.map((s) => (
          <small key={s.stage}>
            第 {s.stage} 阶正答率　{s.rate}
            {s.count > 0 ? `（${s.count} 次）` : ''}
          </small>
        ))}
      </div>
      <div className="row">
        <select
          aria-label="阶段"
          value={stage}
          onChange={(e) => {
            setStage(+e.target.value)
            setLesson('')
            startRound(null)
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <option key={i} value={i}>
              {i ? '第 ' + i + ' 阶' : '全部阶段'}
            </option>
          ))}
        </select>
        <select
          aria-label="课程"
          value={lesson}
          onChange={(e) => {
            setLesson(e.target.value)
            startRound(null)
          }}
        >
          <option value="">全部课程</option>
          {LESSONS.filter((l) => !stage || stage === l.stage).map((l) => (
            <option key={l.id} value={l.id}>
              {l.titleZh}
            </option>
          ))}
        </select>
        {['全部题目', '错题本专项重练', '未做题目'].map((m, i) => (
          <button
            key={m}
            type="button"
            aria-current={!customIds && mode === i ? 'true' : undefined}
            onClick={() => {
              setMode(i)
              startRound(null)
            }}
          >
            {m} ({modeCounts[i]})
          </button>
        ))}
      </div>
      {customIds && (
        <p className="note">
          当前正在专项复练本轮错题（共 {list.length} 题）。
        </p>
      )}
      {finished ? (
        <section className="summary-card" aria-label="本轮刷题总结">
          <h2>本轮练习完成</h2>
          <p>
            本轮共浏览 <strong>{list.length}</strong> 题，实际作答{' '}
            <strong>{roundAnswered}</strong> 题，答对{' '}
            <strong className="good">{roundCorrect}</strong> 题
            {roundAnswered > 0 && (
              <>
                （正答率{' '}
                <strong>{Math.round((100 * roundCorrect) / roundAnswered)}%</strong>）
              </>
            )}
            。
          </p>
          <div className="row">
            {roundWrongIds.length > 0 && (
              <button
                type="button"
                className="primary"
                onClick={() => startRound(roundWrongIds)}
              >
                只练本轮错题（{roundWrongIds.length} 题）
              </button>
            )}
            <button
              type="button"
              className={roundWrongIds.length === 0 ? 'primary' : undefined}
              onClick={() => startRound(null)}
            >
              重新开始本筛选
            </button>
          </div>
        </section>
      ) : q ? (
        <>
          <small>
            問題 {index + 1} / {list.length}
          </small>
          <Question
            key={q.id + ':' + round}
            q={q}
            isLast={index + 1 === list.length}
            answer={answer}
            next={() => (index + 1 === list.length ? setFinished(true) : setIndex(index + 1))}
          />
        </>
      ) : (
        <p>当前筛选下没有题目。</p>
      )}
    </article>
  )
}
