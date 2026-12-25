import { useEffect, useState } from 'react'
import type { Navigate } from './shared'
import { NormalPValueLab } from './visualizers/NormalPValueLab'
import { CorrelationSandbox } from './visualizers/CorrelationSandbox'
import { RegressionFitLab } from './visualizers/RegressionFitLab'
import { MethodAdvisor } from './visualizers/MethodAdvisor'
import { SmallSampleLab } from './visualizers/SmallSampleLab'
import { ReportGeneratorLab } from './visualizers/ReportGeneratorLab'
const tools = {
  normal: NormalPValueLab,
  correlation: CorrelationSandbox,
  regression: RegressionFitLab,
  advisor: MethodAdvisor,
  'small-sample': SmallSampleLab,
  report: ReportGeneratorLab,
}
const names = {
  normal: '正态分布与 p 值',
  correlation: '相关与异常值',
  regression: '回归拟合',
  advisor: '统计方法选择',
  'small-sample': '小样本社科实验',
  report: '日文纪要 / APA 生成',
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

  useEffect(() => {
    if (id && Object.hasOwn(tools, id)) {
      set(id as keyof typeof tools)
    } else if (!id) {
      set('normal')
    }
  }, [id])

  function selectTool(k: keyof typeof tools) {
    set(k)
    go('tools', k)
  }

  return (
    <article>
      <h1>互动实验室</h1>
      <div className="row">
        {(Object.keys(names) as (keyof typeof tools)[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-current={k === name ? 'true' : undefined}
            onClick={() => selectTool(k)}
          >
            {names[k]}
          </button>
        ))}
      </div>
      <Experiment name={name} go={go} />
    </article>
  )
}
