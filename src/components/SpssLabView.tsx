import { useMemo, useState } from 'react'
import type { LabCheck } from '../types/toukei'
import {
  checkNumericTolerance,
  loadPreferredSoftware,
  savePreferredSoftware,
  type SoftwareVersion,
} from '../lib/storage'
import { Syllabus, labs, Complete, type Study } from './shared'
import { Choices } from './QuizView'
import { SpssTable } from './SpssTable'
import { buildLabTutorPrompt } from '../lib/gemini'
import { GeminiTutorPanel } from './GeminiTutorPanel'

type Answer = { input: string | number; correct?: boolean }

function Check({
  item: c,
  answer,
  change,
}: {
  item: LabCheck
  answer?: Answer
  change: (answer: Answer) => void
}) {
  const raw = String(answer?.input ?? '')
  const pick = Number(answer?.input ?? -1)
  const show = answer?.correct !== undefined
  const numeric = c.type === 'numeric'
  const ok = numeric
    ? checkNumericTolerance(raw, c.expected, c.tolerance)
    : pick === c.correctIndex

  function verify() {
    if (numeric ? !raw.trim() : pick < 0) return
    change({ input: numeric ? raw : pick, correct: ok })
  }

  return (
    <section className="lab-check">
      <h3 lang="ja">{c.stemJa}</h3>
      {numeric ? (
        <label className="numeric-row">
          <input
            aria-label={c.stemJa}
            placeholder=".003"
            inputMode="decimal"
            value={raw}
            onChange={(e) => {
              change({ input: e.target.value })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                verify()
              }
            }}
          />
          <span>± {c.tolerance}</span>
        </label>
      ) : (
        <Choices
          options={c.optionsJa}
          value={pick}
          choose={(i) => {
            change({ input: i })
          }}
          correctIndex={c.correctIndex}
          revealed={show}
        />
      )}
      <button type="button" disabled={numeric ? !raw.trim() : pick < 0} onClick={verify}>
        確認する
      </button>
      {show && (
        <p role="status">
          <strong className={ok ? 'good' : 'bad'}>
            {ok ? '✓ 正解' : '✕ 不正解'}　{numeric ? c.expected : c.optionsJa[c.correctIndex]}
          </strong>
          <br />
          {c.explanationZh}
        </p>
      )}
    </section>
  )
}

export function SpssLabView(props: Study) {
  const [answers, setAnswers] = useState<Record<number, Answer>>({})
  const { id, progress, go } = props
  const labIdx = Math.max(
    0,
    labs.findIndex((l) => l.id === id),
  )
  const lab = labs[labIdx] ?? labs[0]
  const prevLab = labIdx > 0 ? labs[labIdx - 1] : null
  const nextLab = labIdx < labs.length - 1 ? labs[labIdx + 1] : null

  const [software, setSoftware] = useState<SoftwareVersion>(loadPreferredSoftware)
  const step = lab.spssSteps.find((s) => s.version === software) ?? lab.spssSteps[0]

  function chooseSoftware(version: SoftwareVersion) {
    setSoftware(version)
    savePreferredSoftware(version)
  }

  const passedCount = useMemo(
    () => lab.checks.filter((_, i) => answers[i]?.correct === true).length,
    [lab.checks, answers],
  )
  const allPassed = lab.checks.length > 0 && passedCount === lab.checks.length

  return (
    <div className="desk">
      <Syllabus items={labs} done={progress.completedLabIds} id={lab.id} select={(i) => go('lab', i)} />
      <article key={lab.id}>
        <small>
          实验 {labIdx + 1} / {labs.length}　/　{lab.titleJa}
        </small>
        <h1>{lab.titleZh}</h1>
        <p>{lab.scenarioZh}</p>
        <div className="row">
          <a download={lab.csvFilename} className="primary" href={'./datasets/' + lab.csvFilename}>
            ↓ 下载 CSV
          </a>
          <button type="button" onClick={() => go('lesson', lab.lessonId)}>
            回看对应课程
          </button>
          <small>仓库内数据集目录：datasets/</small>
        </div>
        <h2>变量字典</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>変数名</th>
                <th>中文含义</th>
                <th>測定尺度</th>
                <th>值标签</th>
              </tr>
            </thead>
            <tbody>
              {lab.variables.map((v) => (
                <tr key={v.nameJa}>
                  <td>{v.nameJa}</td>
                  <td>{v.meaningZh}</td>
                  <td>{v.scale}</td>
                  <td>
                    {Object.entries(v.valueLabels ?? {})
                      .map(([k, val]) => k + '=' + val)
                      .join('、') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2>操作步骤</h2>
        <div className="row">
          {lab.spssSteps.map((s) => (
            <button
              key={s.version}
              type="button"
              aria-current={step.version === s.version ? 'true' : undefined}
              onClick={() => chooseSoftware(s.version)}
            >
              {s.version === 'jamovi' ? 'jamovi（免费开源）' : `SPSS ${s.version}`}
            </button>
          ))}
        </div>
        <p lang="ja">{step.ja}</p>
        <p>{step.zh}</p>
        {lab.versionDiffNoteZh && <p className="note">{lab.versionDiffNoteZh}</p>}
        <h2>
          核对结果{' '}
          <span className="pill">
            已通过 {passedCount} / {lab.checks.length}
          </span>
        </h2>
        {lab.checks.map((c, i) => (
          <Check
            key={i}
            item={c}
            answer={answers[i]}
            change={(answer) => setAnswers((old) => ({ ...old, [i]: answer }))}
          />
        ))}
        {allPassed && !progress.completedLabIds.includes(lab.id) && (
          <p className="answer-box" role="status">
            <strong>全部核对题已通过！</strong>可以点击下方按钮标记本实验已完成。
          </p>
        )}
        <GeminiTutorPanel
          lab
          label="让 Gemini 诊断我的 SPSS 或 jamovi 结果（支持粘贴截图）"
          prompt={(note) =>
            buildLabTutorPrompt(
              lab,
              lab.checks.map((c, i) => {
                const input = answers[i]?.input
                return typeof input === 'number' && c.type !== 'numeric'
                  ? c.optionsJa[input]
                  : input
              }),
              lab.checks.map((_, i) => answers[i]?.correct ?? '未核对'),
              note,
            )
          }
        />
        <details>
          <summary>展开预期 SPSS 输出</summary>
          {lab.expectedTables.map((s, i) => (
            <SpssTable key={i} spec={s} />
          ))}
        </details>
        <div className="row">
          <Complete {...props} id={lab.id} label="标记实验已完成" field="completedLabIds" />
        </div>
        <nav className="pager" aria-label="实验翻页">
          {prevLab ? (
            <button type="button" onClick={() => go('lab', prevLab.id)}>
              ← 上一实验：{prevLab.titleZh}
            </button>
          ) : (
            <span />
          )}
          {nextLab && (
            <button type="button" className="primary" onClick={() => go('lab', nextLab.id)}>
              下一实验：{nextLab.titleZh} →
            </button>
          )}
        </nav>
      </article>
    </div>
  )
}
