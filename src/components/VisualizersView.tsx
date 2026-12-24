import { useState } from 'react'
import type { Navigate } from './shared'
import { NormalPValueLab } from './visualizers/NormalPValueLab'
import { CorrelationSandbox } from './visualizers/CorrelationSandbox'
import { RegressionFitLab } from './visualizers/RegressionFitLab'
import { MethodAdvisor } from './visualizers/MethodAdvisor'
const tools = {
  normal: NormalPValueLab,
  correlation: CorrelationSandbox,
  regression: RegressionFitLab,
  advisor: MethodAdvisor,
}
const names = {
  normal: '正态分布与 p 值',
  correlation: '相关与异常值',
  regression: '回归拟合',
  advisor: '统计方法选择',
}
export function Experiment({ name, go }: { name: keyof typeof tools; go: Navigate }) {
  const Tool = tools[name]
  return (
    <section className="experiment">
      <h2>{names[name]}</h2>
      <Tool go={go} />
    </section>
  )
}
export function VisualizersView({ go, id }: { go: Navigate; id?: string }) {
  const initial = (id && Object.hasOwn(tools, id) ? id : 'normal') as keyof typeof tools
  const [name, set] = useState<keyof typeof tools>(initial)
  return (
    <article>
      <h1>互动实验室</h1>
      <div className="row">
        {(Object.keys(names) as (keyof typeof tools)[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-current={k === name ? 'true' : undefined}
            onClick={() => set(k)}
          >
            {names[k]}
          </button>
        ))}
      </div>
      <Experiment name={name} go={go} />
    </article>
  )
}
