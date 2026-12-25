import { useId, useMemo, useState } from 'react'
import {
  cohenKappa,
  contingencyEffectSize,
  fisherExactTest,
  itemTotalCorrelations,
  mannWhitneyU,
} from '../../lib/stats'
import { Slider } from './Plot'

type SubMode = 'fisher' | 'mann-whitney' | 'effect-size' | 'kappa' | 'cronbach'

const SUB_MODES: { id: SubMode; label: string }[] = [
  { id: 'fisher', label: 'Fisher 精确检验' },
  { id: 'mann-whitney', label: 'Mann-Whitney U' },
  { id: 'effect-size', label: '效应量 φ / V 缩放' },
  { id: 'kappa', label: '编码一致率 κ' },
  { id: 'cronbach', label: '信度 α 反向题' },
]

function fmtP(p: number) {
  if (!Number.isFinite(p)) return '—'
  if (p < 0.001) return '< .001'
  return p.toFixed(4).replace(/^0/, '')
}

function parseNumberList(raw: string): number[] {
  return raw
    .replace(/[，、；;]/g, ',')
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter(Number.isFinite)
}

/* ---------------- 1. Fisher Exact ---------------- */

interface FisherPreset {
  name: string
  note: string
  rows: [string, string]
  cols: [string, string]
  cells: [[number, number], [number, number]]
}

const FISHER_PRESETS: FisherPreset[] = [
  {
    name: 'SNS 感谢表现（好友 vs 上下级，N=20）',
    note: '最小期望频数 = 4.5 < 5：Pearson χ² 误报 p = .025 显著，而 Fisher 精确检验 p = .070 不显著！',
    rows: ['上下级', '亲密好友'],
    cols: ['敬体感谢', '简体/省略'],
    cells: [
      [8, 2],
      [3, 7],
    ],
  },
  {
    name: '小样本实验 A/B 组（含 0 格，N=16）',
    note: '存在 0 频数格时，原始 OR = ad/bc 无定义，需报告 Haldane-Anscombe (+0.5) 校正优势比。',
    rows: ['实验组 A', '对照组 B'],
    cols: ['达成目标', '未达成'],
    cells: [
      [6, 0],
      [2, 8],
    ],
  },
  {
    name: '经典品茶女士实验（N=8）',
    note: 'R. A. Fisher 1935 年经典教材案例：固定边际和 4/4，精确双侧 p = 34/70 ≈ .4857。',
    rows: ['先倒牛奶', '先倒茶'],
    cols: ['判断先奶', '判断先茶'],
    cells: [
      [3, 1],
      [1, 3],
    ],
  },
]

function FisherPanel() {
  const [presetIdx, setPresetIdx] = useState(0)
  const [cells, setCells] = useState<[[number, number], [number, number]]>(FISHER_PRESETS[0].cells)
  const captionId = useId()
  const preset = FISHER_PRESETS[presetIdx]

  const res = useMemo(
    () => fisherExactTest(cells[0][0], cells[0][1], cells[1][0], cells[1][1]),
    [cells],
  )

  function loadPreset(idx: number) {
    setPresetIdx(idx)
    setCells(FISHER_PRESETS[idx].cells.map((r) => [...r]) as [[number, number], [number, number]])
  }

  function updateCell(r: 0 | 1, c: 0 | 1, raw: string) {
    const val = Math.max(0, Math.min(500, Math.round(Number(raw) || 0)))
    setCells((prev) => {
      const next: [[number, number], [number, number]] = [
        [prev[0][0], prev[0][1]],
        [prev[1][0], prev[1][1]],
      ]
      next[r][c] = val
      return next
    })
  }

  const maxProb = Math.max(0.01, ...res.distribution.map((d) => d.prob))
  const falsePositiveGap = res.chi2P < 0.05 && res.p >= 0.05

  return (
    <section aria-label="Fisher 精确检验实验">
      <div className="row">
        {FISHER_PRESETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={presetIdx === i}
            onClick={() => loadPreset(i)}
          >
            {p.name}
          </button>
        ))}
      </div>
      <p className="small-note">{preset.note}</p>

      <div tabIndex={0} role="region" aria-labelledby={captionId} className="scroll">
        <table className="mini-table lab-matrix">
          <caption id={captionId}>2×2 列联表观测频数（括号内为期望频数 E）</caption>
          <thead>
            <tr>
              <th scope="col">分组 \ 结果</th>
              <th scope="col">{preset.cols[0]}</th>
              <th scope="col">{preset.cols[1]}</th>
              <th scope="col">行合计</th>
            </tr>
          </thead>
          <tbody>
            {([0, 1] as const).map((r) => (
              <tr key={r}>
                <th scope="row">{preset.rows[r]}</th>
                {([0, 1] as const).map((c) => {
                  const expVal = res.expected[r][c]
                  const low = res.n > 0 && expVal < 5
                  return (
                    <td key={c} className={low ? 'cell-warn' : undefined}>
                      <label className="cell-input-wrap">
                        <span className="sr-only">
                          {preset.rows[r]} × {preset.cols[c]}
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          step={1}
                          value={cells[r][c]}
                          onChange={(e) => updateCell(r, c, e.target.value)}
                        />
                      </label>
                      <small className={low ? 'bad' : undefined}>
                        E = {expVal.toFixed(2)}
                        {low ? ' (<5)' : ''}
                      </small>
                    </td>
                  )
                })}
                <td>{cells[r][0] + cells[r][1]}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">列合计</th>
              <td>{cells[0][0] + cells[1][0]}</td>
              <td>{cells[0][1] + cells[1][1]}</td>
              <td>
                <strong>N = {res.n}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {res.distribution.length > 0 && (
        <figure className="lab-svg-box">
          <svg
            role="img"
            aria-label="固定边际和下的超几何精确概率分布柱状图"
            viewBox="0 0 500 200"
          >
            <line x1="36" y1="162" x2="480" y2="162" stroke="var(--plot-axis)" />
            {res.distribution.map((item, idx) => {
              const count = res.distribution.length
              const slot = 436 / count
              const barW = Math.min(44, Math.max(8, slot * 0.68))
              const cx = 40 + slot * idx + slot / 2
              const h = (item.prob / maxProb) * 124
              const y = 162 - h
              return (
                <g key={item.a}>
                  <rect
                    x={cx - barW / 2}
                    y={y}
                    width={barW}
                    height={Math.max(1, h)}
                    rx={3}
                    fill={item.inTail ? 'var(--red)' : 'var(--ink)'}
                    fillOpacity={item.isObserved ? 1 : item.inTail ? 0.72 : 0.35}
                    stroke={item.isObserved ? 'var(--ink-strong)' : 'none'}
                    strokeWidth={item.isObserved ? 2 : 0}
                  />
                  {item.isObserved && (
                    <text x={cx} y={Math.max(14, y - 6)} textAnchor="middle" fontSize="11" fill="var(--red)">
                      观测 a={item.a}
                    </text>
                  )}
                  <text x={cx} y="178" textAnchor="middle" fontSize="11" fill="currentColor">
                    {item.a}
                  </text>
                  {count <= 12 && (
                    <text x={cx} y="193" textAnchor="middle" fontSize="9.5" fill="var(--text-muted)">
                      {(item.prob * 100).toFixed(1)}%
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
          <figcaption>
            横轴为左上格 a 的所有可能取值；朱红色柱为概率 ≤ 观测概率 P(a={cells[0][0]}) 的尾部，累加即得双侧精确 p。
          </figcaption>
        </figure>
      )}

      <div className="metric-grid" role="status" aria-live="polite">
        <div className="metric-card metric-highlight">
          <small>Fisher 精确双侧 p（推荐）</small>
          <strong className={res.p < 0.05 ? 'good' : undefined}>p = {fmtP(res.p)}</strong>
          <small>{res.p < 0.05 ? '显著 (p < .05)' : '不显著 (p ≥ .05)'}</small>
        </div>
        <div className="metric-card">
          <small>Pearson χ² 渐近 p（对照）</small>
          <strong>
            χ² = {res.chi2.toFixed(2)} · p = {fmtP(res.chi2P)}
          </strong>
          <small className={res.needsFisher ? 'bad' : undefined}>
            最小期望 E = {res.minExpected.toFixed(2)}
            {res.needsFisher ? ' → 不满足卡方近似条件' : ' → 满足卡方条件'}
          </small>
        </div>
        <div className="metric-card">
          <small>优势比 Odds Ratio</small>
          <strong>
            {res.oddsRatio !== null ? `OR = ${res.oddsRatio.toFixed(2)}` : '原始 OR 无定义（含 0 格）'}
          </strong>
          <small>
            {res.hasZeroCell
              ? `Haldane (+0.5) 校正 OR = ${res.correctedOddsRatio.toFixed(2)}`
              : `Haldane 校正参照：${res.correctedOddsRatio.toFixed(2)}`}
          </small>
        </div>
        <div className="metric-card">
          <small>效应量 φ</small>
          <strong>
            φ = {res.phi.toFixed(3)}（|φ| = {res.absPhi.toFixed(3)}）
          </strong>
          <small>
            {res.absPhi < 0.1 ? '微小' : res.absPhi < 0.3 ? '小效应' : res.absPhi < 0.5 ? '中效应' : '大效应'}
          </small>
        </div>
      </div>

      {falsePositiveGap && (
        <p className="note">
          注意分歧！由于期望频数 &lt; 5 或样本偏小，Pearson χ²（p = {fmtP(res.chi2P)}）给出了偏乐观的“显著”结论，而 Fisher 精确检验（p = {fmtP(res.p)}）显示证据尚不充分——论文务必报告 Fisher 精确检验！
        </p>
      )}
    </section>
  )
}

/* ---------------- 2. Mann-Whitney U ---------------- */

const MW_PRESETS = [
  {
    name: '不同场合感谢长度（字数）',
    labelA: '亲密好友',
    labelB: '上下级',
    a: '4, 6, 5, 8, 7, 10, 6, 9',
    b: '12, 18, 15, 22, 14, 28, 16, 20',
  },
  {
    name: '小样本 5 点量表评分（含并列秩）',
    labelA: '教学法 A',
    labelB: '教学法 B',
    a: '2, 3, 3, 4, 3, 2, 4, 3, 3',
    b: '4, 4, 5, 4, 3, 5, 4, 5, 4',
  },
  {
    name: '含极端异常值（秩检验抗干扰）',
    labelA: '对照组',
    labelB: '实验组',
    a: '10, 11, 12, 13, 14, 15',
    b: '13, 14, 16, 17, 18, 95',
  },
]

function MannWhitneyPanel() {
  const [presetIdx, setPresetIdx] = useState(0)
  const [textA, setTextA] = useState(MW_PRESETS[0].a)
  const [textB, setTextB] = useState(MW_PRESETS[0].b)
  const idA = useId()
  const idB = useId()
  const preset = MW_PRESETS[presetIdx]

  const res = useMemo(
    () => mannWhitneyU(parseNumberList(textA), parseNumberList(textB)),
    [textA, textB],
  )

  function loadPreset(i: number) {
    setPresetIdx(i)
    setTextA(MW_PRESETS[i].a)
    setTextB(MW_PRESETS[i].b)
  }

  return (
    <section aria-label="Mann-Whitney U 非参数检验实验">
      <div className="row">
        {MW_PRESETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={presetIdx === i}
            onClick={() => loadPreset(i)}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="lab-two-col">
        <div className="field-block">
          <label htmlFor={idA}>
            组 A · {preset.labelA}（用逗号或空格分隔，当前 n₁ = {res.n1}）
          </label>
          <input
            id={idA}
            type="text"
            value={textA}
            onChange={(e) => setTextA(e.target.value)}
            placeholder="例如：4, 6, 5, 8, 7"
          />
        </div>
        <div className="field-block">
          <label htmlFor={idB}>
            组 B · {preset.labelB}（用逗号或空格分隔，当前 n₂ = {res.n2}）
          </label>
          <input
            id={idB}
            type="text"
            value={textB}
            onChange={(e) => setTextB(e.target.value)}
            placeholder="例如：12, 18, 15, 22"
          />
        </div>
      </div>

      <div className="rank-strip-box">
        <div className="rank-strip-head">
          <strong>合并排序秩次条（Visual Rank Strip）</strong>
          <small>
            <span className="rank-legend rank-a">组 A：{preset.labelA}</span>{' '}
            <span className="rank-legend rank-b">组 B：{preset.labelB}</span>
            {res.tieGroups > 0 ? ` · 检测到 ${res.tieGroups} 组并列秩（平均秩修正）` : ' · 无并列秩'}
          </small>
        </div>
        {res.rankedItems.length > 0 ? (
          <ol className="rank-strip" aria-label="合并升序秩次排列">
            {res.rankedItems.map((item, idx) => (
              <li
                key={idx}
                className={`rank-chip ${item.group === 'A' ? 'rank-a' : 'rank-b'}${item.tied ? ' rank-tied' : ''}`}
                title={`组 ${item.group} · 原始值 ${item.value} · 秩次 ${item.rank}`}
              >
                <span className="rank-val">{item.value}</span>
                <span className="rank-num">R={item.rank}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p>请在两组中各输入至少 1 个数值。</p>
        )}
      </div>

      <div className="metric-grid" role="status" aria-live="polite">
        <div className="metric-card metric-highlight">
          <small>Mann-Whitney U &amp; Z</small>
          <strong>
            U = {res.u.toFixed(1)} · Z = {res.z.toFixed(3)}
          </strong>
          <small>
            U₁ = {res.u1.toFixed(1)}, U₂ = {res.u2.toFixed(1)}
          </small>
        </div>
        <div className="metric-card">
          <small>
            双侧 p 值（{res.pMethod === 'exact' ? '精确置换 p' : '渐近正态 p'}）
          </small>
          <strong className={res.p < 0.05 ? 'good' : undefined}>p = {fmtP(res.p)}</strong>
          <small>
            {res.pMethod === 'exact'
              ? 'N ≤ 20 且无并列秩，已启用 DP 精确置换分布'
              : '大样本或含并列秩，启用 Σ(t³−t) 修正渐近正态近似'}
          </small>
        </div>
        <div className="metric-card">
          <small>两组中位数与四分位距（非参数汇报）</small>
          <strong>
            A: Mdn={res.median1.toFixed(2)} (IQR={res.iqr1.toFixed(2)})
          </strong>
          <small>
            B: Mdn={res.median2.toFixed(2)} (IQR={res.iqr2.toFixed(2)})
          </small>
        </div>
        <div className="metric-card">
          <small>效应量 r &amp; 秩二列相关</small>
          <strong>
            r = {res.r.toFixed(3)} · r_rb = {res.rankBiserial.toFixed(3)}
          </strong>
          <small>
            {res.r < 0.1 ? '微小' : res.r < 0.3 ? '小效应' : res.r < 0.5 ? '中效应' : '大效应'}（r = |Z|/√N）
          </small>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 3. Effect Size Multiplier ---------------- */

interface EffectPreset {
  name: string
  rows: string[]
  cols: string[]
  matrix: number[][]
}

const EFFECT_PRESETS: EffectPreset[] = [
  {
    name: '2×2 弱关联（放大看 p 暴跌、φ 锁死）',
    rows: ['群体 A', '群体 B'],
    cols: ['策略 1', '策略 2'],
    matrix: [
      [14, 10],
      [10, 14],
    ],
  },
  {
    name: '2×3 语料策略 × 性别',
    rows: ['女性', '男性'],
    cols: ['直接感谢', '谢罪型', '委婉型'],
    matrix: [
      [12, 8, 5],
      [6, 10, 9],
    ],
  },
  {
    name: '3×3 敬语类型 × 关系亲疏',
    rows: ['亲密', '一般', '疏远'],
    cols: ['简体', '礼貌体', '敬语体'],
    matrix: [
      [12, 5, 3],
      [6, 10, 4],
      [2, 6, 12],
    ],
  },
]

function EffectSizePanel() {
  const [presetIdx, setPresetIdx] = useState(0)
  const [baseMatrix, setBaseMatrix] = useState<number[][]>(EFFECT_PRESETS[0].matrix)
  const [mult, setMult] = useState(1)
  const captionId = useId()
  const preset = EFFECT_PRESETS[presetIdx]

  const scaledMatrix = useMemo(
    () => baseMatrix.map((row) => row.map((v) => v * mult)),
    [baseMatrix, mult],
  )
  const baseRes = useMemo(() => contingencyEffectSize(baseMatrix), [baseMatrix])
  const scaledRes = useMemo(() => contingencyEffectSize(scaledMatrix), [scaledMatrix])

  function loadPreset(i: number) {
    setPresetIdx(i)
    setBaseMatrix(EFFECT_PRESETS[i].matrix.map((r) => [...r]))
    setMult(1)
  }

  function updateCell(r: number, c: number, raw: string) {
    const val = Math.max(0, Math.min(500, Math.round(Number(raw) || 0)))
    setBaseMatrix((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? val : v))))
  }

  const is2x2 = baseMatrix.length === 2 && baseMatrix[0].length === 2

  return (
    <section aria-label="效应量样本量缩放直觉实验">
      <div className="row">
        {EFFECT_PRESETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={presetIdx === i}
            onClick={() => loadPreset(i)}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="multiplier-bar">
        <Slider name="样本量放大倍数 k" min={1} max={10} step={1} value={mult} set={setMult} />
        <small>
          拖动滑块将每个单元格同时乘以 <strong>{mult}×</strong>（比例结构完全不变）：观察 χ² 和 p 如何剧变，而 φ / Cramér&apos;s V 纹丝不动！
        </small>
      </div>

      <div tabIndex={0} role="region" aria-labelledby={captionId} className="scroll">
        <table className="mini-table lab-matrix">
          <caption id={captionId}>
            基础频数表（编辑 1× 原始频数；当前放大 {mult}× 后 N = {scaledRes.n}）
          </caption>
          <thead>
            <tr>
              <th scope="col">行 \ 列</th>
              {preset.cols.map((col) => (
                <th scope="col" key={col}>
                  {col}
                </th>
              ))}
              <th scope="col">放大后行计</th>
            </tr>
          </thead>
          <tbody>
            {baseMatrix.map((row, r) => (
              <tr key={r}>
                <th scope="row">{preset.rows[r]}</th>
                {row.map((val, c) => (
                  <td key={c}>
                    <label className="cell-input-wrap">
                      <span className="sr-only">
                        {preset.rows[r]} × {preset.cols[c]}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        step={1}
                        value={val}
                        onChange={(e) => updateCell(r, c, e.target.value)}
                      />
                    </label>
                    {mult > 1 && <small>→ {val * mult}</small>}
                  </td>
                ))}
                <td>{scaledRes.rows[r]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="metric-grid" role="status" aria-live="polite">
        <div className="metric-card">
          <small>样本量 N 与 χ²（随 k 线性膨胀）</small>
          <strong>
            N = {scaledRes.n} · χ²({scaledRes.df}) = {scaledRes.chi2.toFixed(2)}
          </strong>
          <small>
            1× 原始：N = {baseRes.n}, χ² = {baseRes.chi2.toFixed(2)}（当前 ×{mult}）
          </small>
        </div>
        <div className="metric-card">
          <small>p 值（随样本量暴跌）</small>
          <strong className={scaledRes.p < 0.05 ? 'good' : undefined}>
            p = {fmtP(scaledRes.p)}
          </strong>
          <small>1× 原始 p = {fmtP(baseRes.p)}</small>
        </div>
        <div className="metric-card metric-highlight">
          <small>{is2x2 ? 'φ 与 Cramér’s V（完全锁定不变！）' : 'Cramér’s V（完全锁定不变！）'}</small>
          <strong>
            {is2x2 ? `φ = ${scaledRes.phi.toFixed(3)} · ` : ''}V = {scaledRes.cramersV.toFixed(3)}
          </strong>
          <small>
            1× 原始 V = {baseRes.cramersV.toFixed(3)} → 差值 ={' '}
            {Math.abs(scaledRes.cramersV - baseRes.cramersV).toFixed(4)}
          </small>
        </div>
        <div className="metric-card">
          <small>Cohen (1988) 效应量判定（df* = {scaledRes.dfStar}）</small>
          <strong>{scaledRes.interpretation}效应</strong>
          <small>
            阈值：小 ≥ {scaledRes.thresholds.small.toFixed(2)} / 中 ≥ {scaledRes.thresholds.medium.toFixed(2)} / 大 ≥{' '}
            {scaledRes.thresholds.large.toFixed(2)}
          </small>
        </div>
      </div>

      {scaledRes.lowExpectedCells > 0 && (
        <p className="note">
          当前仍有 {scaledRes.lowExpectedCells} 个单元格（{(scaledRes.lowExpectedRatio * 100).toFixed(0)}%）期望频数 &lt; 5（最小 E = {scaledRes.minExpected.toFixed(2)}）。
        </p>
      )}
    </section>
  )
}

/* ---------------- 4. Cohen's Kappa ---------------- */

interface KappaPreset {
  name: string
  note: string
  labels: string[]
  matrix: number[][]
}

const KAPPA_PRESETS: KappaPreset[] = [
  {
    name: 'SNS 感谢策略 3 类标注（A × B 编码员）',
    note: '语料双人独立标注 60 条感谢帖：检验分类操作性定义是否清晰可靠。',
    labels: ['直接感谢', '谢罪型', '委婉/表情'],
    matrix: [
      [18, 2, 1],
      [3, 14, 2],
      [1, 2, 17],
    ],
  },
  {
    name: '高偏态陷阱（85% 一致率但 κ 仅 .26！）',
    note: '表面一致率 Po = 85%，但因为两位编码员都把 ~90% 标为“类 1”，纯靠猜的 Pe 就高达 79.6%，实际净一致率 κ 仅 .26！',
    labels: ['常见类', '罕见类'],
    matrix: [
      [81, 8],
      [7, 4],
    ],
  },
  {
    name: '2 类语料高一致（可靠标注）',
    note: '类别较均衡且对角线占比高：Po = 91.7%，κ = .83（ほぼ完全一致）。',
    labels: ['敬体', '简体'],
    matrix: [
      [28, 2],
      [3, 27],
    ],
  },
]

function KappaPanel() {
  const [presetIdx, setPresetIdx] = useState(0)
  const [matrix, setMatrix] = useState<number[][]>(KAPPA_PRESETS[0].matrix)
  const captionId = useId()
  const preset = KAPPA_PRESETS[presetIdx]

  const res = useMemo(() => cohenKappa(matrix), [matrix])

  function loadPreset(i: number) {
    setPresetIdx(i)
    setMatrix(KAPPA_PRESETS[i].matrix.map((r) => [...r]))
  }

  function updateCell(r: number, c: number, raw: string) {
    const val = Math.max(0, Math.min(999, Math.round(Number(raw) || 0)))
    setMatrix((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? val : v))))
  }

  const poPct = (res.po * 100).toFixed(1)
  const pePct = (res.pe * 100).toFixed(1)

  return (
    <section aria-label="Cohen's Kappa 编码者一致率实验">
      <div className="row">
        {KAPPA_PRESETS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            aria-pressed={presetIdx === i}
            onClick={() => loadPreset(i)}
          >
            {p.name}
          </button>
        ))}
      </div>
      <p className="small-note">{preset.note}</p>

      <div tabIndex={0} role="region" aria-labelledby={captionId} className="scroll">
        <table className="mini-table lab-matrix">
          <caption id={captionId}>双人标注混淆矩阵（绿色对角线为一致单元格，总计 N = {res.n}）</caption>
          <thead>
            <tr>
              <th scope="col">编码员 A \ 编码员 B</th>
              {preset.labels.map((lbl) => (
                <th scope="col" key={lbl}>
                  {lbl}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, r) => (
              <tr key={r}>
                <th scope="row">{preset.labels[r]}</th>
                {row.map((val, c) => (
                  <td key={c} className={r === c ? 'cell-agree' : undefined}>
                    <label className="cell-input-wrap">
                      <span className="sr-only">
                        A:{preset.labels[r]} × B:{preset.labels[c]}
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        step={1}
                        value={val}
                        onChange={(e) => updateCell(r, c, e.target.value)}
                      />
                    </label>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="kappa-bars" aria-label="观测一致率 Po 与偶然一致率 Pe 对比">
        <div className="kappa-bar-row">
          <span>观测一致率 Po = {poPct}%</span>
          <div className="kappa-track">
            <div className="kappa-fill-po" style={{ width: `${Math.min(100, res.po * 100)}%` }} />
          </div>
        </div>
        <div className="kappa-bar-row">
          <span>偶然一致基线 Pe = {pePct}%</span>
          <div className="kappa-track">
            <div className="kappa-fill-pe" style={{ width: `${Math.min(100, res.pe * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="metric-grid" role="status" aria-live="polite">
        <div className="metric-card metric-highlight">
          <small>Cohen&apos;s κ（扣除随机一致后）</small>
          {res.valid ? (
            <>
              <strong className={res.kappa > 0.6 ? 'good' : res.kappa <= 0.4 ? 'bad' : undefined}>
                κ = {res.kappa.toFixed(3)}
              </strong>
              <small>
                95% CI [{res.ciLow.toFixed(3)}, {res.ciHigh.toFixed(3)}]（SE = {res.se.toFixed(3)}）
              </small>
            </>
          ) : (
            <>
              <strong>—（无法计算）</strong>
              <small>
                {res.n === 0
                  ? '总样本量 N = 0，请输入有效标注频数'
                  : '偶然一致率 Pe = 100%（零方差），κ 与 95% CI 均无定义'}
              </small>
            </>
          )}
        </div>
        <div className="metric-card">
          <small>Landis &amp; Koch (1977) 判定</small>
          {res.valid ? (
            <>
              <strong lang="ja">{res.interpretationJa}</strong>
              <small>{res.interpretationZh}</small>
            </>
          ) : (
            <>
              <strong>—</strong>
              <small>κ 无定义时不给出一致度分级判定</small>
            </>
          )}
        </div>
        {res.valid && res.weightedKappa !== null && (
          <div className="metric-card">
            <small>二次加权 κw（有序 3 类参考）</small>
            <strong>κw = {res.weightedKappa.toFixed(3)}</strong>
            <small>当标注类别具有顺序等级时适用</small>
          </div>
        )}
      </div>
    </section>
  )
}

/* ---------------- 5. Cronbach's Alpha ---------------- */

const BASE_LIKERT: number[][] = [
  [5, 5, 4, 5],
  [4, 4, 4, 5],
  [4, 3, 4, 4],
  [3, 4, 3, 3],
  [3, 3, 2, 3],
  [2, 2, 3, 2],
  [2, 1, 2, 2],
  [1, 2, 1, 1],
  [5, 4, 5, 4],
  [2, 3, 2, 1],
]
const REVERSED_Q5 = [1, 2, 2, 3, 3, 4, 4, 5, 1, 4]
const NOISE_Q5 = [2, 5, 1, 4, 5, 3, 5, 3, 1, 4]

function CronbachPanel() {
  const [matrix, setMatrix] = useState<number[][]>(() => BASE_LIKERT.map((r) => [...r]))
  const [itemNames, setItemNames] = useState<string[]>(['Q1', 'Q2', 'Q3', 'Q4'])
  const [modeNote, setModeNote] = useState('4 道同向一致题项，内部一致性高（α ≈ .95）。')
  const captionMatrixId = useId()
  const captionStatsId = useId()

  const res = useMemo(() => itemTotalCorrelations(matrix), [matrix])

  function applyClean() {
    setMatrix(BASE_LIKERT.map((r) => [...r]))
    setItemNames(['Q1', 'Q2', 'Q3', 'Q4'])
    setModeNote('已恢复 4 道同向一致量表。')
  }

  function addReversedItem() {
    setMatrix(BASE_LIKERT.map((r, i) => [...r, REVERSED_Q5[i]]))
    setItemNames(['Q1', 'Q2', 'Q3', 'Q4', 'Q5(未反转)'])
    setModeNote('已加入 1 道未反转计分的反向题 Q5：注意 α 断崖式暴跌，且 Q5 的修正项总相关为负！')
  }

  function addNoiseItem() {
    setMatrix(BASE_LIKERT.map((r, i) => [...r, NOISE_Q5[i]]))
    setItemNames(['Q1', 'Q2', 'Q3', 'Q4', 'Q5(噪声题)'])
    setModeNote('已加入 1 道与主题无关的随机噪声题 Q5：观察“項目削除時の α”定位坏题！')
  }

  function reverseColumn(colIdx: number) {
    setMatrix((prev) => prev.map((row) => row.map((v, j) => (j === colIdx ? 6 - v : v))))
    setItemNames((prev) =>
      prev.map((name, j) => (j === colIdx ? name.replace('(未反转)', '(已反转)') : name)),
    )
    setModeNote(`已将第 ${colIdx + 1} 题执行 6 − x 反向计分，观察 α 与项总相关立即恢复！`)
  }

  function updateCell(r: number, c: number, raw: string) {
    const val = Math.max(1, Math.min(5, Math.round(Number(raw) || 1)))
    setMatrix((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? val : v))))
  }

  const verdict =
    res.alpha >= 0.8
      ? { text: '良好 (α ≥ .80)', cls: 'good' }
      : res.alpha >= 0.7
        ? { text: '合格 (.70 ≤ α < .80)', cls: 'good' }
        : { text: '偏低或存在反向题 (α < .70)', cls: 'bad' }

  return (
    <section aria-label="Cronbach's Alpha 反向题与删题实验">
      <div className="row">
        <button type="button" onClick={applyClean}>
          恢复一致量表（4 题）
        </button>
        <button type="button" onClick={addReversedItem}>
          加入 1 道未反转的反向题
        </button>
        <button type="button" onClick={addNoiseItem}>
          加入 1 道噪声题
        </button>
        {itemNames.length >= 5 && (
          <button type="button" className="primary" onClick={() => reverseColumn(4)}>
            对 Q5 执行反向计分 (6 − x)
          </button>
        )}
      </div>
      <p className="small-note">{modeNote}</p>

      <div className="metric-grid" role="status" aria-live="polite">
        <div className="metric-card metric-highlight">
          <small>Cronbach&apos;s α（内部一致性信度）</small>
          <strong className={verdict.cls}>α = {res.alpha.toFixed(3)}</strong>
          <small>{verdict.text}</small>
        </div>
        <div className="metric-card">
          <small>量表规模</small>
          <strong>
            {matrix.length} 名被试 × {itemNames.length} 道题（5 点 Likert）
          </strong>
          <small>若某题「項目削除時の α」明显高于当前 α，优先排查是否未反转或表述跑题</small>
        </div>
      </div>

      <div tabIndex={0} role="region" aria-labelledby={captionStatsId} className="scroll">
        <table className="mini-table output">
          <caption id={captionStatsId}>項目合計統計（SPSS 信頼性分析对照表）</caption>
          <thead>
            <tr>
              <th scope="col">题项</th>
              <th scope="col">平均</th>
              <th scope="col">SD</th>
              <th scope="col">修正済み項目-合計相関</th>
              <th scope="col">項目削除時の α</th>
              <th scope="col">诊断建议</th>
            </tr>
          </thead>
          <tbody>
            {res.items.map((item) => {
              const negCorr = item.correctedItemTotal < 0
              const gain = item.alphaIfDeleted - res.alpha > 0.03
              return (
                <tr key={item.index} className={negCorr || gain ? 'row-alert' : undefined}>
                  <td className="stub">{itemNames[item.index]}</td>
                  <td>{item.mean.toFixed(2)}</td>
                  <td>{item.sd.toFixed(2)}</td>
                  <td className={negCorr ? 'bad' : undefined}>{item.correctedItemTotal.toFixed(3)}</td>
                  <td className={gain ? 'good' : undefined}>{item.alphaIfDeleted.toFixed(3)}</td>
                  <td className="stub">
                    {negCorr ? (
                      <span className="bad">⚠ 负相关：疑似未反转反向题</span>
                    ) : gain ? (
                      <span className="bad">建议删题（删后 α +{ (item.alphaIfDeleted - res.alpha).toFixed(3) }）</span>
                    ) : (
                      <span className="good">保留</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <details>
        <summary>展开编辑 10 名被试的原始 Likert 评分矩阵（1–5 分）</summary>
        <div tabIndex={0} role="region" aria-labelledby={captionMatrixId} className="scroll">
          <table className="mini-table lab-matrix">
            <caption id={captionMatrixId}>10 名被试作答矩阵（点击数字可实时修改）</caption>
            <thead>
              <tr>
                <th scope="col">被试</th>
                {itemNames.map((n) => (
                  <th scope="col" key={n}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, r) => (
                <tr key={r}>
                  <th scope="row">P{r + 1}</th>
                  {row.map((val, c) => (
                    <td key={c}>
                      <label className="cell-input-wrap">
                        <span className="sr-only">
                          P{r + 1} {itemNames[c]}
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={5}
                          step={1}
                          value={val}
                          onChange={(e) => updateCell(r, c, e.target.value)}
                        />
                      </label>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

/* ---------------- Main Lab Container ---------------- */

export function SmallSampleLab() {
  const [mode, setMode] = useState<SubMode>('fisher')

  return (
    <div className="small-sample-lab">
      <p className="small-note">
        面向社会科学、日语教育与语料库语言学小样本研究（问卷、SNS 感谢表达、双人标注）：直接动手验证小样本下为什么不能盲用 χ²、非参数秩次如何排布、样本量如何“制造假显著”，以及反向题如何摧毁 α。
      </p>
      <div className="row submode-bar" role="group" aria-label="小样本实验切换">
        {SUB_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-current={mode === m.id ? 'true' : undefined}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'fisher' && <FisherPanel />}
      {mode === 'mann-whitney' && <MannWhitneyPanel />}
      {mode === 'effect-size' && <EffectSizePanel />}
      {mode === 'kappa' && <KappaPanel />}
      {mode === 'cronbach' && <CronbachPanel />}
    </div>
  )
}
