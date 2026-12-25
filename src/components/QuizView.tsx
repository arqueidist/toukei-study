import { useCallback, useEffect, useMemo, useState } from 'react'
import { QUIZZES } from '../data/quizzes'
import { LESSONS } from '../data/lessons'
import type { QuizQuestion } from '../types/toukei'
import {
  buildFsrsDueQueue,
  createEmptyCard,
  previewRatings,
  scheduleCard,
  summarizeFsrs,
  type FsrsCard,
  type FsrsRating,
} from '../lib/fsrs'
import { useFsrsNow } from '../lib/useFsrsNow'
import { labs, type Study } from './shared'
import { buildQuizTutorPrompt, buildReviewReportPrompt } from '../lib/gemini'
import { GeminiTutorPanel } from './GeminiTutorPanel'
import { SpssTable } from './SpssTable'

const FSRS_RATING_LABELS: Record<FsrsRating, string> = {
  1: '重来',
  2: '困难',
  3: '良好',
  4: '轻松',
}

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
  existingCard,
  answer,
  regradeFsrs,
  next,
}: {
  q: QuizQuestion
  isLast: boolean
  existingCard?: FsrsCard
  answer: (i: number, baseCard: FsrsCard, rating: FsrsRating, now: number) => void
  regradeFsrs: (
    quizId: string,
    baseCard: FsrsCard,
    rating: FsrsRating,
    answeredAt: number,
    wasCorrect: boolean,
  ) => void
  next: () => void
}) {
  const [pick, setPick] = useState(-1)
  const [done, setDone] = useState(false)
  const [hint, setHint] = useState(false)
  const [show, setShow] = useState(false)
  const [fsrsOrigin, setFsrsOrigin] = useState<{ baseCard: FsrsCard; answeredAt: number } | null>(
    null,
  )
  const [fsrsRating, setFsrsRating] = useState<FsrsRating | null>(null)

  const submitAnswer = useCallback(
    (choiceIdx: number) => {
      const now = Date.now()
      const baseCard = existingCard ?? createEmptyCard(q.id, now)
      const defaultRating: FsrsRating = choiceIdx === q.correctIndex ? 3 : 1
      setFsrsOrigin({ baseCard, answeredAt: now })
      setFsrsRating(defaultRating)
      answer(choiceIdx, baseCard, defaultRating, now)
      setDone(true)
      setShow(true)
    },
    [existingCard, q.id, q.correctIndex, answer],
  )

  const ratingPreviews = useMemo(
    () => (fsrsOrigin ? previewRatings(fsrsOrigin.baseCard, fsrsOrigin.answeredAt) : []),
    [fsrsOrigin],
  )

  function adjustFsrsRating(rating: FsrsRating) {
    if (!fsrsOrigin) return
    setFsrsRating(rating)
    regradeFsrs(q.id, fsrsOrigin.baseCard, rating, fsrsOrigin.answeredAt, pick === q.correctIndex)
  }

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
          submitAnswer(pick)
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
  }, [done, pick, q.optionsJa.length, submitAnswer, next])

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
          onClick={() => submitAnswer(pick)}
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
      {done && fsrsOrigin && (
        <div className="fsrs-rate-bar" role="group" aria-label="FSRS 记忆自评调整">
          <div className="fsrs-rate-head">
            <strong>FSRS 自评微调</strong>
            <small>
              {pick === q.correctIndex
                ? '猜对或不稳？点“困难”或“重来”强制提前回炉'
                : '已默认记为“重来”，也可按掌握程度调整'}
            </small>
          </div>
          <div className="fsrs-rate-btns">
            {ratingPreviews.map(({ rating, interval }) => (
              <button
                key={rating}
                type="button"
                className={`fsrs-chip fsrs-chip-${rating}`}
                aria-pressed={fsrsRating === rating}
                onClick={() => adjustFsrsRating(rating)}
              >
                {rating} {FSRS_RATING_LABELS[rating]} · {interval}
              </button>
            ))}
          </div>
          {fsrsRating && (
            <small className="fsrs-rate-status" role="status" aria-live="polite">
              已调度下次复习：{ratingPreviews.find((x) => x.rating === fsrsRating)?.interval}后
              {fsrsRating === 1 ? '（将优先回炉）' : ''}
            </small>
          )}
        </div>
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
  const [mode, setMode] = useState(() => (id === 'fsrs' ? 3 : 0))
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [roundWrongIds, setRoundWrongIds] = useState<string[]>([])
  const [roundCorrect, setRoundCorrect] = useState(0)
  const [roundAnswered, setRoundAnswered] = useState(0)
  const [customIds, setCustomIds] = useState<string[] | null>(null)
  // Freeze membership & clock for a practice round so submitting never replaces feedback.
  const [snapshot, setSnapshot] = useState(progress)
  const [roundNow, setRoundNow] = useState(() => Date.now())
  const [round, setRound] = useState(0)

  function startRound(nextCustomIds: string[] | null = null) {
    setIndex(0)
    setFinished(false)
    setRoundWrongIds([])
    setRoundCorrect(0)
    setRoundAnswered(0)
    setCustomIds(nextCustomIds)
    setSnapshot(progress)
    setRoundNow(Date.now())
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

  const fsrsClock = useFsrsNow(progress.fsrsCards)

  const liveNow = useMemo(
    () => Math.max(fsrsClock, Date.now()),
    [fsrsClock, progress, round, stage, lesson],
  )

  const fsrsSummary = useMemo(
    () => summarizeFsrs(baseList, progress.fsrsCards, progress.wrongQuizIds, liveNow),
    [baseList, progress.fsrsCards, progress.wrongQuizIds, liveNow],
  )

  const modeCounts = useMemo(
    () => [
      baseList.length,
      baseList.filter((q) => progress.wrongQuizIds.includes(q.id)).length,
      baseList.filter((q) => !liveAnsweredSet.has(q.id)).length,
      fsrsSummary.dueCount,
    ],
    [baseList, progress.wrongQuizIds, liveAnsweredSet, fsrsSummary.dueCount],
  )

  const list = useMemo(() => {
    if (customIds) {
      const set = new Set(customIds)
      return QUIZZES.filter((q) => set.has(q.id))
    }
    if (mode === 3) {
      return buildFsrsDueQueue(baseList, snapshot.fsrsCards, snapshot.wrongQuizIds, roundNow)
    }
    return baseList.filter((q) =>
      mode === 1
        ? snapshot.wrongQuizIds.includes(q.id)
        : mode === 2
          ? !answeredSet.has(q.id)
          : true,
    )
  }, [customIds, baseList, mode, snapshot.fsrsCards, snapshot.wrongQuizIds, answeredSet, roundNow])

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

  const answer = useCallback(
    (selectedIndex: number, baseCard: FsrsCard, rating: FsrsRating, now: number) => {
      if (!q) return
      const correct = selectedIndex === q.correctIndex
      setRoundAnswered((n) => n + 1)
      if (correct) setRoundCorrect((n) => n + 1)
      else setRoundWrongIds((ids) => (ids.includes(q.id) ? ids : [...ids, q.id]))

      const wrong = progress.wrongQuizIds.filter((k) => k !== q.id)
      const scheduled = scheduleCard(baseCard, rating, now).card
      update({
        ...progress,
        wrongQuizIds: correct ? wrong : [...wrong, q.id],
        quizHistory: [
          ...progress.quizHistory,
          { quizId: q.id, selectedIndex, correct, timestamp: now },
        ],
        fsrsCards: {
          ...(progress.fsrsCards ?? {}),
          [q.id]: scheduled,
        },
      })
    },
    [q, progress, update],
  )

  const regradeFsrs = useCallback(
    (
      quizId: string,
      baseCard: FsrsCard,
      rating: FsrsRating,
      answeredAt: number,
      wasCorrect: boolean,
    ) => {
      const scheduled = scheduleCard(baseCard, rating, answeredAt).card
      const wrongWithout = progress.wrongQuizIds.filter((k) => k !== quizId)
      const nextWrong =
        rating === 1 || !wasCorrect ? [...wrongWithout, quizId] : wrongWithout
      update({
        ...progress,
        wrongQuizIds: nextWrong,
        fsrsCards: {
          ...(progress.fsrsCards ?? {}),
          [quizId]: scheduled,
        },
      })
    },
    [progress, update],
  )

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
      <div className="fsrs-summary-bar" aria-label="FSRS 记忆调度总览">
        <span>
          <strong>FSRS 错题回炉</strong> · 已入库 <b>{fsrsSummary.trackedCount}</b> 题 · 当前到期{' '}
          <b className={fsrsSummary.dueCount > 0 ? 'bad' : 'good'}>{fsrsSummary.dueCount}</b> 题 · 平均回忆率{' '}
          <b>
            {fsrsSummary.avgRetrievability !== null
              ? `${Math.round(fsrsSummary.avgRetrievability * 100)}%`
              : '—'}
          </b>
        </span>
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
        {[
          { label: `全部题目 (${modeCounts[0]})`, idx: 0 },
          { label: `错题本专项重练 (${modeCounts[1]})`, idx: 1 },
          { label: `未做题目 (${modeCounts[2]})`, idx: 2 },
          { label: `FSRS 错题回炉 (${modeCounts[3]} 到期)`, idx: 3 },
        ].map((m) => (
          <button
            key={m.idx}
            type="button"
            aria-current={!customIds && mode === m.idx ? 'true' : undefined}
            onClick={() => {
              setMode(m.idx)
              startRound(null)
            }}
          >
            {m.label}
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
            existingCard={progress.fsrsCards?.[q.id]}
            answer={answer}
            regradeFsrs={regradeFsrs}
            next={() => (index + 1 === list.length ? setFinished(true) : setIndex(index + 1))}
          />
        </>
      ) : (
        <p>
          {mode === 3
            ? '当前筛选下暂无到期 FSRS 回炉题。做题后会自动进入遗忘曲线调度，错题也会自动纳入。'
            : '当前筛选下没有题目。'}
        </p>
      )}
    </article>
  )
}
