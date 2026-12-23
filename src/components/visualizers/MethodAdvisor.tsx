import { useState } from 'react'
import { labs, type Navigate } from '../shared'
const methods = [
  ['分类', '连续', '两组独立', '独立样本 t 检验', '独立サンプルの t 検定', 'lab-02'],
  ['分类', '连续', '两次配对', '配对样本 t 检验', '対応のある t 検定', 'lab-03'],
  ['分类', '连续', '三组及以上独立', '单因素方差分析', '一元配置分散分析', 'lab-05'],
  ['分类', '分类', '独立观测', '卡方独立性检验', '独立性のカイ二乗検定', 'lab-04'],
  ['连续', '连续', '单组 · 线性相关', '皮尔逊相关', 'ピアソンの積率相関係数', 'lab-06'],
  ['连续', '连续', '单组 · 多变量预测', '多元线性回归', '重回帰分析', 'lab-07'],
  ['有序', '有序', '单组 · 单调相关', '斯皮尔曼秩相关', 'スピアマンの順位相関係数', 'lab-06'],
  ['有序', '连续', '单组 · 单调相关', '斯皮尔曼秩相关', 'スピアマンの順位相関係数', 'lab-06'],
  ['连续', '有序', '单组 · 单调相关', '斯皮尔曼秩相关', 'スピアマンの順位相関係数', 'lab-06'],
]
export function MethodAdvisor({ go }: { go: Navigate }) {
  const [method, set] = useState(methods[0])
  const lab = labs.find((l) => l.id === method[5])!
  return (
    <>
      <div className="row">
        {['自变量尺度', '因变量尺度', '组数 / 配对与目的'].map((label, i) => {
          const choices = methods.filter((m) => m.slice(0, i).every((v, j) => method[j] === v))
          return (
            <label key={label}>
              {label}
              <select
                value={method[i]}
                onChange={(e) => set(choices.find((m) => m[i] === e.target.value)!)}
              >
                {[...new Set(choices.map((m) => m[i]))].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          )
        })}
      </div>
      <h3>
        {method[3]}　<mark lang="ja">{method[4]}</mark>
      </h3>
      <small>仅列出课程涵盖的设计。请在实操前核对独立性、分布与样本量条件。</small>
      {lab.spssSteps.map((s) => (
        <details key={s.version}>
          <summary>{s.version === 'jamovi' ? 'jamovi（免费开源）' : `SPSS ${s.version}`}　双语菜单路径</summary>
          <p lang="ja">{s.ja}</p>
          {s.zh}
        </details>
      ))}
      <div className="row">
        <button onClick={() => go('lesson', lab.lessonId)}>查看课程</button>
        <button onClick={() => go('lab', lab.id)}>进入 SPSS / jamovi 实操</button>
      </div>
    </>
  )
}
