import type { ReactNode } from 'react'
export function Slider({
  name,
  value,
  set,
  min,
  max,
  step = 0.01,
}: {
  name: string
  value: number
  set: (v: number) => void
  min: number
  max: number
  step?: number
}) {
  return (
    <label>
      {name}　<b>{+value.toFixed(3)}</b>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const v = e.target.valueAsNumber
          if (Number.isFinite(v)) set(v)
        }}
      />
    </label>
  )
}
export function Plot({ children, title }: { children: ReactNode; title: string }) {
  return (
    <svg role="img" aria-label={title} viewBox="0 0 500 244">
      {[20, 70, 120, 170, 220].map((y) => (
        <path key={y} d={'M20 ' + y + 'H480'} stroke="var(--plot-grid)" />
      ))}
      {children}
    </svg>
  )
}
