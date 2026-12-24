import { useDeferredValue, useMemo, useState } from 'react'
import { GLOSSARY } from '../data/glossary'

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().trim()

export function GlossaryView({ id }: { id?: string }) {
  const [stage, setStage] = useState(0)
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState(id ?? '')
  const [core, setCore] = useState(false)
  const [copiedId, setCopiedId] = useState('')

  const deferredQuery = useDeferredValue(query)

  const pool = useMemo(
    () => GLOSSARY.filter((g) => !stage || stage === g.stage),
    [stage],
  )

  const categories = useMemo(
    () => [...new Set(pool.map((g) => g.category))],
    [pool],
  )

  const list = useMemo(() => {
    const q = normalize(deferredQuery)
    return pool.filter(
      (g) =>
        (!core || g.core) &&
        (!category || category === g.category) &&
        (!q ||
          [g.termJa, g.termZh, g.reading, g.abbr, g.spssLabel].some(
            (v) => v && normalize(v).includes(q),
          )),
    )
  }, [pool, core, category, deferredQuery])

  async function copyTerm(entryId: string, text: string) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
      }
      setCopiedId(entryId)
      window.setTimeout(() => setCopiedId((cur) => (cur === entryId ? '' : cur)), 1500)
    } catch {
      /* Clipboard may be blocked. */
    }
  }

  return (
    <article>
      <h1>中日术语大全</h1>
      <div className="row">
        <input
          type="search"
          aria-label="搜索术语"
          placeholder="中文、かな、ANOVA、SPSS 标签…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" onClick={() => setQuery('')}>
            清空
          </button>
        )}
        <label>
          <input type="checkbox" checked={core} onChange={() => setCore(!core)} />
          仅看核心必背
        </label>
      </div>
      <div className="row">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            type="button"
            aria-current={i === stage ? 'true' : undefined}
            onClick={() => {
              setStage(i)
              setCategory('')
            }}
          >
            {i ? '第 ' + i + ' 阶' : '全部'}
          </button>
        ))}
        <select
          aria-label="术语分类"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">全部分类</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <small className="inline-count">共 {list.length} 条</small>
      </div>
      <table className="words">
        <thead>
          <tr>
            <th>日本語 / 読み</th>
            <th>中文</th>
            <th>一句话理解</th>
            <th>SPSS 标签</th>
          </tr>
        </thead>
        <tbody>
          {list.map((g) => (
            <tr key={g.id}>
              <td lang="ja">
                <div className="term-cell-head">
                  <b>{g.termJa}</b>
                  <button
                    type="button"
                    className="copy-mini"
                    aria-label={`复制 ${g.termJa}`}
                    onClick={() => void copyTerm(g.id, g.termJa)}
                  >
                    {copiedId === g.id ? '已复制' : '复制'}
                  </button>
                </div>
                <small>
                  {g.reading} {g.abbr}
                </small>
              </td>
              <td>{g.termZh}</td>
              <td>{g.explanationZh}</td>
              <td>{g.spssLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!list.length && <p>未找到匹配术语，请调整筛选条件。</p>}
    </article>
  )
}
