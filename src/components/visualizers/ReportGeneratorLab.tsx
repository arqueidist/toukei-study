import { useId, useMemo, useRef, useState } from 'react'
import {
  generateReport,
  REPORT_METHODS,
  REPORT_PRESETS,
  validateReportInput,
  type ReportInputMap,
  type ReportMethodId,
} from '../../lib/report-generator'

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;inset-block-start:0;opacity:0'
  document.body.append(ta)
  ta.select()
  try {
    return document.execCommand('copy')
  } finally {
    ta.remove()
    previousFocus?.focus({ preventScroll: true })
  }
}

export function ReportGeneratorLab() {
  const [method, setMethod] = useState<ReportMethodId>('independent-t')
  const [inputs, setInputs] = useState<ReportInputMap>(() =>
    structuredClone(REPORT_PRESETS),
  )
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [copyStatus, setCopyStatus] = useState<{ ja: string; apa: string }>({ ja: '', apa: '' })
  const timers = useRef<{ ja?: number; apa?: number }>({})
  const lastAnnouncement = useRef('')
  const methodSelectId = useId()
  const symbolsCaptionId = useId()

  const meta = useMemo(
    () => REPORT_METHODS.find((m) => m.id === method) ?? REPORT_METHODS[0],
    [method],
  )

  const currentInput = inputs[method]

  const validation = useMemo(
    () => validateReportInput(method, currentInput, drafts),
    [method, currentInput, drafts],
  )

  const report = useMemo(
    () => (validation.valid ? generateReport(method, currentInput) : null),
    [validation.valid, method, currentInput],
  )

  function updateField(key: string, value: string | number | boolean) {
    setInputs((prev) => ({
      ...prev,
      [method]: {
        ...prev[method],
        [key]: value,
      },
    }))
  }

  function resetPreset() {
    setDrafts({})
    setInputs((prev) => ({
      ...prev,
      [method]: structuredClone(REPORT_PRESETS[method]),
    }))
  }

  async function copyText(slot: 'ja' | 'apa', text: string) {
    window.clearTimeout(timers.current[slot])
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      } else {
        ok = legacyCopy(text)
      }
    } catch {
      ok = legacyCopy(text)
    }

    let message = ok ? '已复制' : '复制失败，请手动选中复制'
    if (message === lastAnnouncement.current) message += '\u00A0'
    lastAnnouncement.current = message

    setCopyStatus((prev) => ({ ...prev, [slot]: message }))
    timers.current[slot] = window.setTimeout(() => {
      setCopyStatus((prev) => ({ ...prev, [slot]: '' }))
    }, 2200)
  }

  return (
    <div className="report-lab">
      <p className="small-note">
        把 SPSS 26/27+ 或 jamovi 输出表里的数字填入下方，立即生成符合日本大学紀要・卒業論文（だ・である体）与 APA 7th 规范（自动处理前导 0 与 p &lt; .001 规则）的汇报句，并逐项拆解每个统计符号的含义。
      </p>

      <div className="row report-toolbar">
        <label htmlFor={methodSelectId} className="report-select-label">
          选择统计方法
          <select
            id={methodSelectId}
            value={method}
            onChange={(e) => {
              setDrafts({})
              setMethod(e.target.value as ReportMethodId)
            }}
          >
            {REPORT_METHODS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.labelZh}（{m.labelJa}）
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={resetPreset}>
          载入示例数据
        </button>
        <span className="pill report-cat">{meta.categoryZh}</span>
      </div>

      <div className="report-grid">
        {meta.fields.map((field) => {
          const fieldId = `rep-${method}-${field.key}`
          const record = currentInput as unknown as Record<string, string | number | boolean>
          const val = record[field.key]

          if (field.type === 'checkbox') {
            return (
              <div key={field.key} className="report-field report-field-check">
                <label htmlFor={fieldId}>
                  <input
                    id={fieldId}
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => updateField(field.key, e.target.checked)}
                  />
                  {field.labelZh}
                </label>
                <small className="field-hint">
                  SPSS: {field.spssHint} · jamovi: {field.jamoviHint}
                </small>
              </div>
            )
          }

          if (field.type === 'select' && field.options) {
            return (
              <div key={field.key} className="report-field">
                <label htmlFor={fieldId}>{field.labelZh}</label>
                <select
                  id={fieldId}
                  value={String(val)}
                  onChange={(e) => updateField(field.key, e.target.value)}
                >
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <small className="field-hint">
                  SPSS: {field.spssHint} · jamovi: {field.jamoviHint}
                </small>
              </div>
            )
          }

          const draftKey = `${method}:${field.key}`
          const fieldError = validation.errors[field.key]
          const errId = `${fieldId}-err`
          const displayVal =
            field.type === 'number'
              ? (drafts[draftKey] ?? String(val ?? ''))
              : String(val ?? '')

          return (
            <div
              key={field.key}
              className={`report-field${fieldError ? ' report-field-invalid' : ''}`}
            >
              <label htmlFor={fieldId}>{field.labelZh}</label>
              <input
                id={fieldId}
                type={field.type}
                step={field.step}
                min={field.min}
                max={field.max}
                aria-invalid={fieldError ? 'true' : undefined}
                aria-describedby={fieldError ? errId : undefined}
                value={displayVal}
                onChange={(e) => {
                  if (field.type === 'number') {
                    const raw = e.target.value
                    setDrafts((prev) => ({ ...prev, [draftKey]: raw }))
                    const parsed = raw.trim() ? Number(raw) : Number.NaN
                    if (Number.isFinite(parsed)) updateField(field.key, parsed)
                  } else {
                    updateField(field.key, e.target.value)
                  }
                }}
                onBlur={() => {
                  if (field.type === 'number') {
                    const raw = drafts[draftKey]
                    if (raw !== undefined && raw.trim() && Number.isFinite(Number(raw))) {
                      setDrafts((prev) => {
                        const next = { ...prev }
                        delete next[draftKey]
                        return next
                      })
                    }
                  }
                }}
              />
              {fieldError && (
                <small id={errId} className="bad field-error">
                  {fieldError}
                </small>
              )}
              <small className="field-hint">
                SPSS: {field.spssHint} · jamovi: {field.jamoviHint}
              </small>
            </div>
          )
        })}
      </div>

      {!validation.valid || !report ? (
        <div className="report-error-box" role="alert">
          <strong>以下数值超出合法范围或无效，已暂停生成与复制：</strong>
          <ul className="compact-list">
            {validation.errorList.map((err) => (
              <li key={err.key}>{err.message}</li>
            ))}
          </ul>
          <small>请修正上方标红字段（或点击“载入示例数据”恢复），恢复合法范围后立即自动生成标准句。</small>
        </div>
      ) : (
        <>
          <div className="report-outputs">
            <section className="report-card" aria-label="日文纪要体生成结果">
              <div className="report-card-head">
                <div>
                  <h3>日文纪要・卒论体（だ・である体）</h3>
                  {report.significant !== null && (
                    <small className={report.significant ? 'good' : undefined}>
                      {report.significant ? '判定：統計的に有意 (p < .05)' : '判定：有意差なし (p ≥ .05)'}
                    </small>
                  )}
                </div>
                <div className="copy-wrap">
                  <button
                    type="button"
                    className="primary copy-btn"
                    onClick={() => void copyText('ja', report.jaSentence)}
                  >
                    复制日文句
                  </button>
                  <span className="copy-status" role="status" aria-live="polite">
                    {copyStatus.ja}
                  </span>
                </div>
              </div>
              <p className="report-sentence" lang="ja">
                {report.jaSentence}
              </p>
            </section>

            <section className="report-card" aria-label="APA 7th 英文生成结果">
              <div className="report-card-head">
                <div>
                  <h3>APA 7th 标准英文汇报</h3>
                  <small>有界统计量 (p, r, R², η², α, κ, φ, V) 自动省略前导 0；无界统计量保留前导 0</small>
                </div>
                <div className="copy-wrap">
                  <button
                    type="button"
                    className="copy-btn"
                    onClick={() => void copyText('apa', report.apaSentence)}
                  >
                    复制 APA 句
                  </button>
                  <span className="copy-status" role="status" aria-live="polite">
                    {copyStatus.apa}
                  </span>
                </div>
              </div>
              <p className="report-sentence" lang="en">
                {report.apaSentence}
              </p>
            </section>
          </div>

          <div tabIndex={0} role="region" aria-labelledby={symbolsCaptionId} className="scroll">
            <table className="mini-table symbol-breakdown-table">
              <caption id={symbolsCaptionId}>符号逐项拆解表（对照上方句子中的每一个统计量）</caption>
              <thead>
                <tr>
                  <th scope="col">符号</th>
                  <th scope="col">当前格式值</th>
                  <th scope="col">日文术语</th>
                  <th scope="col">含义与写作提示</th>
                </tr>
              </thead>
              <tbody>
                {report.symbols.map((s) => (
                  <tr key={s.symbol}>
                    <th scope="row">
                      <code>{s.symbol}</code>
                    </th>
                    <td>
                      <code>{s.value}</code>
                    </td>
                    <td lang="ja">{s.termJa}</td>
                    <td>
                      {s.meaningZh}
                      {s.tipZh && <small>{s.tipZh}</small>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
