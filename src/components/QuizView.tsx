import { useState } from 'react'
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
}: {
  options: string[]
  value: number
  choose: (v: number) => void
  locked?: boolean
}) {
  return (
    <div lang="ja">
      {options.map((o, i) => (
        <button
          className="choice"
          key={i}
          disabled={locked}
          aria-pressed={value === i}
          onClick={() => choose(i)}
        >
          {i + 1}． {o}
        </button>
      ))}
    </div>
  )
}
function Question({
  q,
  answer,
  next,
}: {
  q: QuizQuestion
  answer: (i: number) => void
  next: () => void
}) {
  const [pick, setPick] = useState(-1),
    [done, setDone] = useState(false),
    [hint, setHint] = useState(false),
    [show, setShow] = useState(false)
  return (
    <>
      <h2 lang="ja">{q.stemJa}</h2>
      {q.table && <SpssTable spec={q.table} japaneseOnly />}
      <Choices options={q.optionsJa} value={pick} choose={setPick} locked={done} />
      <div className="row">
        <button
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
        <button aria-expanded={hint} onClick={() => setHint(!hint)}>
          💡 中文提示
        </button>
        <button aria-expanded={show} onClick={() => setShow(!show)}>
          📖 中文详解（附日语术语）
        </button>
      </div>
      {hint && <p className="note">{q.hintZh}</p>}
      {done && (
        <strong role="status" className={pick === q.correctIndex ? 'good' : 'bad'}>
          {pick === q.correctIndex ? '正解' : '不正解'}
        </strong>
      )}
      {show && (
        <p>
          正解　{q.correctIndex + 1}．{q.optionsJa[q.correctIndex]}
          <br />
          {q.explanationZh}
        </p>
      )}
      <GeminiTutorPanel key={pick} label="让 Gemini 解析我的作答"
        prompt={note => buildQuizTutorPrompt(q, pick, pick === q.correctIndex) + '\n' + note} />
      <button onClick={next}>次の問題 →</button>
    </>
  )
}
export function QuizView({ id, progress, update }: Study) {
  const [stage, setStage] = useState(0),
    [lesson, setLesson] = useState(id),
    [mode, setMode] = useState(0),
    [index, setIndex] = useState(0)
  // Freeze membership for a practice round so submitting never replaces feedback.
  const [snapshot, setSnapshot] = useState(progress),
    [round, setRound] = useState(0)
  function reset() {
    setIndex(0)
    setSnapshot(progress)
    setRound(round + 1)
  }
  const list = QUIZZES.filter(
    (q) =>
      (!stage || stage === q.stage) &&
      (!lesson || lesson === q.lessonId) &&
      (mode === 1
        ? snapshot.wrongQuizIds.includes(q.id)
        : mode === 2
          ? !snapshot.quizHistory.some((a) => a.quizId === q.id)
          : true),
  )
  const q = list[index]
  function answer(selectedIndex: number) {
    const correct = selectedIndex === q.correctIndex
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
      <GeminiTutorPanel label="生成错题本 AI 复盘"
        prompt={note => buildReviewReportPrompt(progress, LESSONS, QUIZZES, labs) + '\n' + note} />
      <div className="row">
        {[1, 2, 3].map((i) => {
          const ids = new Set(QUIZZES.filter((q) => q.stage === i).map((q) => q.id)),
            history = progress.quizHistory.filter((a) => ids.has(a.quizId))
          return (
            <small key={i}>
              第 {i} 阶正答率　
              {history.length
                ? Math.round((100 * history.filter((a) => a.correct).length) / history.length) + '%'
                : '—'}
            </small>
          )
        })}
      </div>
      <div className="row">
        <select
          aria-label="阶段"
          value={stage}
          onChange={(e) => {
            setStage(+e.target.value)
            setLesson('')
            reset()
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
            reset()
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
            aria-current={mode === i}
            onClick={() => {
              setMode(i)
              reset()
            }}
          >
            {m}
          </button>
        ))}
      </div>
      {q ? (
        <>
          <small>
            問題 {index + 1} / {list.length}
          </small>
          <Question
            key={q.id + ':' + round}
            q={q}
            answer={answer}
            next={() => (index + 1 === list.length ? reset() : setIndex(index + 1))}
          />
        </>
      ) : (
        <p>当前筛选下没有题目。</p>
      )}
    </article>
  )
}
