import { useState } from 'react'
import { Plot, Slider } from './Plot'
const ys = [2, 3, 2, 5, 3, 6, 7, 5, 8, 7, 9]
const mean = ys.reduce((a, b) => a + b) / ys.length
const sst = ys.reduce((a, y) => a + (y - mean) ** 2, 0)
const slope =
  ys.reduce((a, y, i) => a + (i - 5) * (y - mean), 0) / ys.reduce((a, _, i) => a + (i - 5) ** 2, 0)
export function RegressionFitLab() {
  const [m, setM] = useState(0.4),
    [b, setB] = useState(3)
  const fit = (i: number) => b + m * i,
    sse = ys.reduce((a, y, i) => a + (fit(i) - y) ** 2, 0)
  const low = Math.min(0, b, fit(10)),
    high = Math.max(10, b, fit(10))
  const X = (i: number) => 30 + i * 44,
    Y = (v: number) => 220 - (200 * (v - low)) / (high - low)
  return (
    <>
      <div className="row">
        <Slider name="斜率" min={-1} max={2} value={m} set={setM} />
        <Slider name="截距" min={-4} max={8} value={b} set={setB} />
        <button
          onClick={() => {
            setM(slope)
            setB(mean - 5 * slope)
          }}
        >
          一键 OLS 最佳拟合
        </button>
      </div>
      <Plot title="回归线与残差">
        {ys.map((y, i) => (
          <g key={i}>
            <line x1={X(i)} x2={X(i)} y1={Y(y)} y2={Y(fit(i))} stroke="var(--red)" strokeWidth="2" />
            <circle cx={X(i)} cy={Y(y)} r="5" fill="currentColor" />
          </g>
        ))}
        <line x1="30" x2="470" y1={Y(b)} y2={Y(fit(10))} stroke="currentColor" strokeWidth="2" />
      </Plot>
      <strong>
        SSE = {sse.toFixed(3)}　R² = {(1 - sse / sst).toFixed(3)}
      </strong>
      <p>红线表示残差（残差）。OLS 让残差平方和最小。手动拟合比直接预测均值更差时，R² 会小于 0。</p>
    </>
  )
}
