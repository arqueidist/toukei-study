import { useState } from 'react'
import { tTwoTailedP, tCdf } from '../../lib/stats'
import { Slider, Plot } from './Plot'
export function NormalPValueLab() {
  const [n, setN] = useState(40),
    [d, setD] = useState(0.3),
    [alpha, setAlpha] = useState(0.05),
    [two, setTwo] = useState(true)
  const df = n - 1,
    t = d * Math.sqrt(n),
    p = two ? tTwoTailedP(t, df) : tCdf(-t, df)
  let lo = 0,
    hi = 5
  for (let i = 0; i < 35; i++) {
    const mid = (lo + hi) / 2
    if (tCdf(-mid, df) > alpha / (two ? 2 : 1)) lo = mid
    else hi = mid
  }
  // Student density relative to its peak. Keep the cutoff and p on the same distribution.
  const x = (z: number) => 250 + 46 * z,
    y = (z: number) => 220 - 192 * (1 + (z * z) / df) ** (-n / 2)
  const curve = (a: number, b: number) =>
    Array.from({ length: 161 }, (_, i) => {
      const z = a + ((b - a) * i) / 160
      return x(z) + ',' + y(z)
    }).join(' ')
  const marker = x(Math.max(-5, Math.min(5, t)))
  return (
    <>
      <div className="row">
        <Slider name="样本量 n" min={10} max={200} step={1} value={n} set={setN} />
        <Slider name="均值差 / 标准差" min={-1} max={1} value={d} set={setD} />
        <label>
          α{' '}
          <select value={alpha} onChange={(e) => setAlpha(+e.target.value)}>
            <option>0.05</option>
            <option>0.01</option>
          </select>
        </label>
        <label>
          <input type="checkbox" checked={two} onChange={() => setTwo(!two)} />
          {two ? '双侧' : '单侧（右尾）'}
        </label>
      </div>
      <Plot title="单样本 t 分布与拒绝域">
        {(two ? [-1, 1] : [1]).map((sign) => (
          <polygon
            key={sign}
            points={
              x(sign * hi) + ',220 ' + curve(sign * hi, sign * 5) + ' ' + x(sign * 5) + ',220'
            }
            fill="var(--red)"
            fillOpacity="0.85"
          />
        ))}
        <polyline points={curve(-5, 5)} stroke="currentColor" strokeWidth="2" fill="none" />
        <path d={'M' + marker + ' 22V220'} stroke="var(--green)" strokeWidth="2" />
        <text x={marker} y="17" textAnchor="middle" fill="currentColor">
          {t < -5 ? '← t' : t > 5 ? 't →' : 't'}
        </text>
        {[-4, -2, 0, 2, 4].map((z) => (
          <text key={z} x={x(z)} y="238" textAnchor="middle" fill="currentColor">
            {z}
          </text>
        ))}
      </Plot>
      <strong>
        t = {t.toFixed(3)}　p {p < 0.001 ? '< .001' : '= ' + p.toFixed(5)}　
        {p < alpha ? '拒绝原假设 · 帰無仮説を棄却' : '证据不足 · 棄却できない'}
      </strong>
      <p>
        朱红色为拒绝域（棄却域），临界值 {two ? '±' : ''}
        {hi.toFixed(3)}。固定均值差和标准差时，样本越大，标准误越小。自由度 {df}，t
        分布随样本增大趋近正态分布。
      </p>
    </>
  )
}
