import { useState } from 'react'
import { pearsonCorr, spearmanCorr } from '../../lib/stats'
import { Slider, Plot } from './Plot'
// Symmetric noise has zero covariance with the centered x grid.
const standard = (v: number[]) => {
  const mean = v.reduce((a, b) => a + b) / v.length
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length) || 1
  return v.map((a) => (a - mean) / sd)
}
const grid = standard(Array.from({ length: 35 }, (_, i) => i - 17)),
  noise = standard(grid.map((x) => Math.cos(x * x * 43)))
export function CorrelationSandbox() {
  const [r, setR] = useState(0.65),
    [out, setOut] = useState(false)
  const x = [...grid],
    y = x.map((a, i) => a * r + noise[i] * Math.sqrt(1 - r * r))
  if (out) {
    x.push(4)
    y.push(r < 0 ? 4 : -4)
  }
  return (
    <>
      <div className="row">
        <Slider name="目标 r" value={r} set={setR} min={-0.95} max={0.95} />
        <label>
          <input type="checkbox" checked={out} onChange={() => setOut(!out)} />
          加入异常值
        </label>
      </div>
      <Plot title="相关性散点图">
        <path d="M250 20V220M20 120H480" stroke="var(--plot-axis)" />
        {x.map((a, i) => (
          <circle
            key={i}
            cx={250 + a * 54}
            cy={120 - y[i] * 24}
            r="5"
            fill={a === 4 ? 'var(--red)' : 'currentColor'}
          />
        ))}
      </Plot>
      <strong>
        Pearson r = {pearsonCorr(x, y).toFixed(3)}　Spearman ρ = {spearmanCorr(x, y).toFixed(3)}
      </strong>
      <p>
        比较加入红点前后的变化。皮尔逊相关看数值的线性关系，順位相関只看排序，极端数值的影响通常较小。
      </p>
    </>
  )
}
