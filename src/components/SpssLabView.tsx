import { useState } from 'react'
import type { LabCheck } from '../types/toukei'
import { checkNumericTolerance } from '../lib/storage'
import { Syllabus, labs, Complete, type Study } from './shared'
import { Choices } from './QuizView'
import { SpssTable } from './SpssTable'
import { buildLabTutorPrompt } from '../lib/gemini'
import { GeminiTutorPanel } from './GeminiTutorPanel'

type Answer = { input: string | number; correct?: boolean }
function Check({ item: c, answer, change }: {
  item: LabCheck
  answer?: Answer
  change: (answer: Answer) => void
}) {
  const raw = String(answer?.input ?? '')
  const pick = Number(answer?.input ?? -1)
  const show = answer?.correct !== undefined
  const numeric = c.type === 'numeric'
  const ok = numeric ? checkNumericTolerance(raw, c.expected, c.tolerance) : pick === c.correctIndex
  return (
    <section>
      <h3 lang="ja">{c.stemJa}</h3>
      {numeric ? (
        <label>
          <input
            aria-label={c.stemJa}
            placeholder=".003"
            value={raw}
            onChange={(e) => {
              change({ input: e.target.value })
            }}
          />
          　± {c.tolerance}
        </label>
      ) : (
        <Choices
          options={c.optionsJa}
          value={pick}
          choose={(i) => {
            change({ input: i })
          }}
        />
      )}
      <button disabled={numeric ? !raw.trim() : pick < 0}
        onClick={() => change({ input: numeric ? raw : pick, correct: ok })}>
        確認する
      </button>
      {show && (
        <p role="status">
          <strong className={ok ? 'good' : 'bad'}>
            {ok ? '正解' : '不正解'}　{numeric ? c.expected : c.optionsJa[c.correctIndex]}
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
  const { id, progress, go } = props,
    lab = labs.find((l) => l.id === id)!
  const [index, setIndex] = useState(0),
    step = lab.spssSteps[index]
  return (
    <div className="desk">
      <Syllabus items={labs} done={progress.completedLabIds} id={id} select={(i) => go('lab', i)} />
      <article key={id}>
        <small>{lab.titleJa}</small>
        <h1>{lab.titleZh}</h1>
        <p>{lab.scenarioZh}</p>
        <div className="row">
          <a download={lab.csvFilename} className="primary" href={'./datasets/' + lab.csvFilename}>
            ↓ 下载 CSV
          </a>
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
                      .map(([k, v]) => k + '=' + v)
                      .join('、') || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2>操作步骤</h2>
        {lab.spssSteps.map((s, i) => (
          <button key={s.version} aria-current={index === i} onClick={() => setIndex(i)}>
            {s.version === 'jamovi' ? 'jamovi（免费开源）' : `SPSS ${s.version}`}
          </button>
        ))}
        <p lang="ja">{step.ja}</p>
        <p>{step.zh}</p>
        <p className="note">{lab.versionDiffNoteZh}</p>
        <h2>核对结果</h2>
        {lab.checks.map((c, i) => (
          <Check key={i} item={c} answer={answers[i]}
            change={answer => setAnswers(old => ({ ...old, [i]: answer }))} />
        ))}
        <GeminiTutorPanel lab label="让 Gemini 诊断我的 SPSS 或 jamovi 结果（支持粘贴截图）"
          prompt={note => buildLabTutorPrompt(lab, lab.checks.map((c, i) => {
            const input = answers[i]?.input
            return typeof input === 'number' && c.type !== 'numeric' ? c.optionsJa[input] : input
          }), lab.checks.map((_, i) => answers[i]?.correct ?? '未核对'), note)} />
        <details>
          <summary>展开预期 SPSS 输出</summary>
          {lab.expectedTables.map((s, i) => (
            <SpssTable key={i} spec={s} />
          ))}
        </details>
        <Complete {...props} label="标记实验已完成" field="completedLabIds" />
      </article>
    </div>
  )
}
