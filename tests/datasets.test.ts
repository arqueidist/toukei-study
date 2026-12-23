import { test, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import type { SpssLabItem } from '../src/types/toukei'
import * as s from '../src/lib/stats'
import { labResults } from '../src/lib/lab-results'
const labs: SpssLabItem[] = JSON.parse(readFileSync('src/data/generated-spss-labs.json', 'utf8'))
test('inventory', () => {
  expect(labs).toHaveLength(9)
  expect([...new Set(labs.map((l) => l.stage))]).toEqual([1, 2, 3])
  for (const dir of ['datasets', 'public/datasets'])
    expect(
      readdirSync(dir)
        .filter((f) => f.endsWith('.csv'))
        .sort(),
    ).toEqual(labs.map((l) => l.csvFilename))
})
labs.forEach((lab, index) =>
  test(lab.csvFilename, () => {
    const buf = readFileSync('datasets/' + lab.csvFilename)
    expect(buf.equals(readFileSync('public/datasets/' + lab.csvFilename))).toBe(true)
    expect(buf.subarray(0, 3).toString('hex')).toBe('efbbbf')
    const [header, ...lines] = new TextDecoder('utf8', { fatal: true })
      .decode(buf)
      .trimEnd()
      .split(/\r?\n/)
    expect(header.split(',')).toEqual(lab.variables.map((v) => v.nameJa))
    expect(lines.length).toBeGreaterThanOrEqual(30)
    const rows = lines.map((line, i) => {
      const cells = line.split(',')
      expect(cells.length).toBe(lab.variables.length)
      expect(cells.every((c) => c.trim() !== '' && Number.isFinite(+c))).toBe(true)
      expect(+cells[0]).toBe(i + 1)
      return cells.slice(1).map(Number)
    })
    const { expectedTables, checks } = labResults(index, rows, header.split(',').slice(1))
    expect(lab.expectedTables).toEqual(expectedTables)
    for (const t of expectedTables)
      for (const row of t.rows) expect(row.length).toBe(t.headers.length)
    expect(lab.checks).toEqual(checks)
    expect(lab.spssSteps.map((s) => s.version)).toEqual(['26', '27+', 'jamovi'])
    for (const step of lab.spssSteps) {
      expect(step.zh.trim()).not.toBe('')
      expect(step.ja.trim()).not.toBe('')
    }
    const numeric = lab.checks.filter((c) => c.type === 'numeric')
    const col = (i: number) => rows.map((r) => r[i])
    const groups = [1, 2, 3].map((g) => rows.filter((r) => r[0] === g).map((r) => r[1]))
    const primary = [
      () => s.descriptiveStats(col(1)).mean,
      () => s.independentTTest(groups[0], groups[1]).student.t,
      () => s.pairedTTest(col(0), col(1)).t,
      () =>
        s.chiSquareIndependence(
          groups.map((g) => [1, 2, 3].map((j) => g.filter((x) => x === j).length)),
        ).chi2,
      () => s.oneWayAnova(groups).f,
      () => s.pearsonCorr(col(0), col(1)),
      () =>
        s.multipleRegression(
          rows.map((r) => r.slice(0, 3)),
          col(3),
        ).r2,
      () => s.cronbachAlpha(rows).alpha,
      () => s.kmoAndFactorAnalysis(rows, 2).kmo,
    ][index]()
    expect(numeric[0].expected).toBeCloseTo(primary, 10)
    const extra: number[] = []
    if (index === 0) extra.push(s.descriptiveStats(col(1)).sd)
    if (index === 1) {
      const { welch } = s.independentTTest(groups[0], groups[1])
      extra.push(welch.p, welch.df)
    }
    if (index === 3) extra.push(Math.sqrt(primary / (2 * rows.length)))
    if (index === 5) extra.push(s.spearmanCorr(col(0), col(1)))
    if (index === 8) {
      const [a, b] = s.kmoAndFactorAnalysis(rows, 2).eigenvalues
      extra.push(((a + b) * 100) / 8)
      const k = s.kMeansCluster(rows, 2)
      expect(lab.expectedTables.at(-1)?.rows.map((r) => r[1])).toEqual(k.counts)
    }
    expect(numeric.length).toBe(1 + extra.length)
    extra.forEach((value, i) => expect(numeric[i + 1].expected).toBeCloseTo(value, 10))
    const mcq = checks.find((c) => c.type === 'mcq')!
    expect(mcq.optionsJa[mcq.correctIndex]).toBeTruthy()
  }),
)
