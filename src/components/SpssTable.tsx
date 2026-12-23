import type { SpssTableSpec } from '../types/toukei'
export function SpssTable({
  spec: s,
  japaneseOnly = false,
}: {
  spec: SpssTableSpec
  japaneseOnly?: boolean
}) {
  return (
    <figure>
      <div className="scroll" lang="ja">
        <table className="output">
          <caption>
            {s.titleJa}
            <small>{s.subtitleJa}</small>
          </caption>
          <thead>
            {s.headerGroups && (
              <tr>
                {s.headerGroups.map((g, i) => (
                  <th key={i} colSpan={g.span}>
                    {g.labelJa}
                  </th>
                ))}
              </tr>
            )}
            <tr>
              {s.headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {s.rows.map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td
                    key={j}
                    className={
                      j === 0 && typeof v === 'string' && !/^[+-]?[\d.]+$/.test(v)
                        ? 'stub'
                        : undefined
                    }
                  >
                    {typeof v === 'number' && !Number.isInteger(v) ? Number(v.toFixed(3)) : v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {s.footnotesJa?.map((n) => (
          <small key={n}>{n}</small>
        ))}
      </div>
      {!japaneseOnly && s.versionNoteZh && <span className="note">{s.versionNoteZh}</span>}
    </figure>
  )
}
