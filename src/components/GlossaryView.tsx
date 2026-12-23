import { useState } from 'react'
import { GLOSSARY } from '../data/glossary'
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().trim()
export function GlossaryView({ id }: { id?: string }) {
  const [stage, setStage] = useState(0),
    [category, setCategory] = useState(''),
    [query, setQuery] = useState(id ?? ''),
    [core, setCore] = useState(false)
  const pool = GLOSSARY.filter((g) => !stage || stage === g.stage)
  const list = pool.filter(
    (g) =>
      (!core || g.core) &&
      (!category || category === g.category) &&
      [g.termJa, g.termZh, g.reading, g.abbr, g.spssLabel].some(
        (v) => v && normalize(v).includes(normalize(query)),
      ),
  )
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
        <label>
          <input type="checkbox" checked={core} onChange={() => setCore(!core)} />
          仅看核心必背
        </label>
      </div>
      <div className="row">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            aria-current={i === stage}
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
          {[...new Set(pool.map((g) => g.category))].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        {list.length} 条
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
                <b>{g.termJa}</b>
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
      {!list.length && '未找到匹配术语，请调整筛选条件。'}
    </article>
  )
}
