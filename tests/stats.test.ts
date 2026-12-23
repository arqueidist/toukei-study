import { test, expect } from 'vitest'
import * as s from '../src/lib/stats'
const close = (x: number, y: number) => expect(x).toBeCloseTo(y, 6)
const a = [1, 2, 3],
  b = [2, 4, 6]
test('sample moments and distributions', () => {
  const d = s.descriptiveStats([10, 12, 15, 18, 20])
  expect(d).toMatchObject({ mean: 15, median: 15, variance: 17 })
  close(d.sd, 4.123105626)
  close(s.fCdf(1, 4, 4), 0.5)
  close(s.tCdf(1, 1), 0.75)
  close(s.chiSquareCdf(2, 2), 1 - Math.exp(-1))
  close(s.mulberry32(1)(), 0.62707394)
  close(s.normalPdf(0), 0.39894228)
  close(s.normalCdf(-1.96), 0.024997895)
  close(s.tTwoTailedP(2.22813885, 10), 0.05)
})
test('independent and paired', () => {
  const { student, welch, levene } = s.independentTTest(a, b)
  close(student.t, -Math.sqrt(2.4))
  close(student.p, 0.19626118)
  close(welch.df, 50 / 17)
  close(welch.t, student.t)
  close(levene.f, 0.8)
  close(levene.p, 0.421648255)
  close(welch.p, 0.2208808405)
  const paired = s.pairedTTest(a, b)
  close(paired.t, -Math.sqrt(12))
  close(paired.p, 0.0741799)
})
test('contingency and group comparisons', () => {
  const c = s.chiSquareIndependence([
    [10, 20, 30],
    [30, 20, 10],
  ])
  close(c.chi2, 20)
  close(c.p, Math.exp(-10))
  close(c.v, Math.sqrt(1 / 6))
  close(c.adjustedResiduals[0][0], -Math.sqrt(15))
  const r = s.oneWayAnova([a, [3, 4, 5], [5, 6, 7]])
  close(r.f, 12)
  close(r.p, 0.008)
  close(r.etaSquared, 0.8)
  expect([r.df1, r.df2]).toEqual([2, 6])
  close(r.pairwise[0].tukeyP, 0.10886702)
  close(r.pairwise[0].bonferroniP, 0.14947579)
})
test('correlations with ties', () => {
  close(s.pearsonCorr(a, [1, 4, 2]), Math.sqrt(3 / 28))
  close(s.spearmanCorr(a, [1, 1, 2]), Math.sqrt(0.75))
})
test('orthogonal model with known residuals', () => {
  const r = s.multipleRegression(
    [
      [-1, -1],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1],
    ],
    [8, 10, 7, 9, 12, 14],
    ['x', 'z'],
  )
  const [constant, x, z] = r.coefficients
  close(constant.b, 10)
  close(x.b, 2)
  close(z.b, 1)
  close(x.se, 1)
  close(x.beta, 4 / Math.sqrt(34))
  close(x.t, 2)
  close(x.p, 0.13932597)
  close(x.vif, 1)
  close(r.r2, 22 / 34)
  close(r.adjR2, 14 / 34)
  close(r.f, 2.75)
})
test('reliability and independent blocks', () => {
  const r = s.cronbachAlpha([
    [1, 1, 1],
    [2, 2, 2],
    [3, 3, 3],
  ])
  close(r.alpha, 1)
  close(r.alphaIfDeleted[0], 1)
  // Orthogonal Walsh columns give two equicorrelation blocks (r=.8).
  const m = Array.from({ length: 16 }, (_, i) => {
    const w = (j: number) => ((i & j).toString(2).split('1').length % 2 ? 1 : -1)
    return Array.from({ length: 8 }, (_, j) => 2 * w(j < 4 ? 1 : 2) + w(j + 3))
  })
  const f = s.kmoAndFactorAnalysis(m, 2)
  close(f.kmo, 6.76 / 7.76)
  close(f.eigenvalues[0], 3.4)
  close(Math.max(...f.loadings[0].map(Math.abs)), Math.sqrt(0.85))
  const k = s.kMeansCluster([[0], [2], [10], [12]], 2, 42)
  expect(k.centroids.flat().sort((x, y) => x - y)).toEqual([1, 11])
})
test('undefined statistics stay finite', () => {
  const x = [1, 1, 1],
    m = x.map(() => x)
  expect(s.pearsonCorr(x, a)).toBe(0)
  expect(s.spearmanCorr(x, a)).toBe(0)
  expect(s.pearsonCorr([0.1, 0.1, 0.1], [0.1, 0.1, 0.1])).toBe(0)
  expect(s.multipleRegression([[1], [2], [3], [4]], [3, 5, 7, 9])).toMatchObject({
    valid: false,
    r2: 1,
  })
  expect(s.independentTTest([], a).welch.valid).toBe(false)
  const results = [
    s.descriptiveStats([]),
    s.independentTTest(x, x),
    s.pairedTTest(x, x),
    s.chiSquareIndependence([[0]]),
    s.oneWayAnova([x, x]),
    s.multipleRegression(m, x, a.map(String)),
    s.cronbachAlpha(m),
    s.kmoAndFactorAnalysis(m, 2),
    s.kMeansCluster(m, 2),
    s.normalPdf(0, 0, 0),
    s.tTwoTailedP(1, 0),
  ]
  expect(JSON.stringify(results)).not.toContain('null')
})

test('correlated predictors and unequal item variances', () => {
  const model = s.multipleRegression(
    [
      [-1, -2],
      [-1, 0],
      [0, -1],
      [0, 1],
      [1, 0],
      [1, 2],
    ],
    [8, 10, 7, 9, 12, 14],
  )
  const x = model.coefficients[1]
  close(x.b, 1)
  close(x.se, Math.sqrt(5 / 3))
  close(x.vif, 5 / 3)
  const scale = s.cronbachAlpha([
    [1, 1, 1],
    [2, 2, 1],
    [3, 3, 2],
  ])
  close(scale.alpha, 18 / 19)
  close(scale.alphaIfDeleted[0], 6 / 7)
  close(scale.alphaIfDeleted[2], 1)
})
