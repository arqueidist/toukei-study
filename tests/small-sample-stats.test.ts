import { describe, expect, it } from 'vitest'
import {
  cohenKappa,
  contingencyEffectSize,
  fisherExactTest,
  itemTotalCorrelations,
  mannWhitneyU,
} from '../src/lib/stats'

describe('fisherExactTest', () => {
  it('matches textbook Lady Tasting Tea exact hypergeometric benchmarks', () => {
    const tea31 = fisherExactTest(3, 1, 1, 3)
    expect(tea31.n).toBe(8)
    expect(tea31.minExpected).toBe(2)
    expect(tea31.needsFisher).toBe(true)
    expect(tea31.p).toBeCloseTo(34 / 70, 10)
    expect(tea31.oddsRatio).toBeCloseTo(9, 10)
    expect(tea31.phi).toBeCloseTo(0.5, 10)
    expect(tea31.absPhi).toBeCloseTo(0.5, 10)
    expect(tea31.valid).toBe(true)

    const tea40 = fisherExactTest(4, 0, 0, 4)
    expect(tea40.p).toBeCloseTo(2 / 70, 10)
    expect(tea40.oddsRatio).toBeNull()
    expect(tea40.hasZeroCell).toBe(true)
    expect(tea40.correctedOddsRatio).toBeCloseTo(81, 10)
  })

  it('reveals Pearson chi-square anti-conservatism on small expected counts', () => {
    const sns = fisherExactTest(8, 2, 3, 7)
    expect(sns.n).toBe(20)
    expect(sns.minExpected).toBeCloseTo(4.5, 10)
    expect(sns.needsFisher).toBe(true)
    expect(sns.chi2P).toBeLessThan(0.05)
    expect(sns.p).toBeCloseTo(11720 / 167960, 10)
    expect(sns.p).toBeGreaterThan(0.05)
  })

  it('stays finite on degenerate tables', () => {
    const zero = fisherExactTest(0, 0, 0, 0)
    expect(zero.valid).toBe(false)
    expect(zero.p).toBe(1)
    expect(zero.phi).toBe(0)
    expect(Number.isFinite(zero.correctedOddsRatio)).toBe(true)
  })
})

describe('mannWhitneyU', () => {
  it('computes exact permutation p-value for small untied samples', () => {
    const sep = mannWhitneyU([1, 2, 3, 4], [5, 6, 7, 8])
    expect(sep.valid).toBe(true)
    expect(sep.pMethod).toBe('exact')
    expect(sep.u).toBe(0)
    expect(sep.u1).toBe(0)
    expect(sep.u2).toBe(16)
    expect(sep.p).toBeCloseTo(2 / 70, 10)
    expect(sep.rankBiserial).toBeCloseTo(1, 10)
    expect(sep.median1).toBe(2.5)
    expect(sep.median2).toBe(6.5)

    const sym = mannWhitneyU([1, 4], [2, 3])
    expect(sym.pMethod).toBe('exact')
    expect(sym.u).toBe(2)
    expect(sym.z).toBe(0)
    expect(sym.p).toBe(1)
    expect(sym.rankBiserial).toBe(0)
  })

  it('applies tie-corrected variance and asymptotic normal p when ties exist', () => {
    const a = [1, 2, 2, 3]
    const b = [2, 3, 4, 5]
    const res = mannWhitneyU(a, b)
    expect(res.valid).toBe(true)
    expect(res.pMethod).toBe('asymptotic')
    expect(res.tieGroups).toBe(2)
    // Combined sorted: 1(1), 2,2,2(avg 3), 3,3(avg 5.5), 4(7), 5(8)
    // Group A ranks: 1 + 3 + 3 + 5.5 = 12.5 => u1 = 12.5 - 10 = 2.5
    expect(res.rankSum1).toBeCloseTo(12.5, 10)
    expect(res.u1).toBeCloseTo(2.5, 10)
    expect(res.u2).toBeCloseTo(13.5, 10)
    expect(res.u).toBeCloseTo(2.5, 10)
    // Tie sum: (3^3 - 3) + (2^3 - 2) = 24 + 6 = 30
    // Var(U) = (16/12) * (9 - 30/56) = (4/3) * (474/56) = 79/7
    const expectedZ = (2.5 - 8) / Math.sqrt(79 / 7)
    expect(res.z).toBeCloseTo(expectedZ, 10)
    expect(res.r).toBeCloseTo(Math.abs(expectedZ) / Math.sqrt(8), 10)
    expect(res.rankBiserial).toBeCloseTo(1 - 5 / 16, 10)
  })

  it('returns finite fallback on all-tied or empty groups', () => {
    const allTied = mannWhitneyU([3, 3, 3], [3, 3, 3])
    expect(allTied.valid).toBe(false)
    expect(allTied.p).toBe(1)
    expect(allTied.z).toBe(0)

    const empty = mannWhitneyU([], [1, 2, 3])
    expect(empty.valid).toBe(false)
    expect(empty.p).toBe(1)
  })
})

describe('contingencyEffectSize', () => {
  it('keeps phi and Cramers V strictly invariant while chi2 scales linearly with sample size', () => {
    const m2x2 = [
      [14, 10],
      [10, 14],
    ]
    const s1 = contingencyEffectSize(m2x2)
    const s5 = contingencyEffectSize(m2x2.map((r) => r.map((v) => v * 5)))
    const s10 = contingencyEffectSize(m2x2.map((r) => r.map((v) => v * 10)))

    expect(s5.chi2).toBeCloseTo(s1.chi2 * 5, 10)
    expect(s10.chi2).toBeCloseTo(s1.chi2 * 10, 10)
    expect(s10.p).toBeLessThan(s5.p)
    expect(s5.p).toBeLessThan(s1.p)
    expect(s5.phi).toBeCloseTo(s1.phi, 12)
    expect(s10.phi).toBeCloseTo(s1.phi, 12)
    expect(s10.cramersV).toBeCloseTo(s1.cramersV, 12)
    expect(s1.dfStar).toBe(1)
    expect(s1.interpretation).toBe('小')

    const m3x3 = [
      [12, 5, 3],
      [6, 10, 4],
      [2, 6, 12],
    ]
    const b1 = contingencyEffectSize(m3x3)
    const b8 = contingencyEffectSize(m3x3.map((r) => r.map((v) => v * 8)))
    expect(b1.dfStar).toBe(2)
    expect(b1.thresholds.medium).toBeCloseTo(0.3 / Math.sqrt(2), 10)
    expect(b8.cramersV).toBeCloseTo(b1.cramersV, 12)
    expect(b8.chi2).toBeCloseTo(b1.chi2 * 8, 10)
  })
})

describe('cohenKappa', () => {
  it('matches textbook Fleiss-Cohen-Everitt kappa, SE, and Landis & Koch verdict', () => {
    const res = cohenKappa([
      [20, 5],
      [10, 15],
    ])
    expect(res.valid).toBe(true)
    expect(res.n).toBe(50)
    expect(res.po).toBeCloseTo(0.7, 10)
    expect(res.pe).toBeCloseTo(0.5, 10)
    expect(res.kappa).toBeCloseTo(0.4, 10)
    expect(res.se).toBeCloseTo(Math.sqrt(0.016128), 8)
    expect(res.weightedKappa).toBeNull()
    expect(res.interpretationJa).toBe('まずまずの一致')
  })

  it('captures high-skew paradox and computes quadratic weighted kappa for 3x3', () => {
    const skew = cohenKappa([
      [81, 8],
      [7, 4],
    ])
    expect(skew.po).toBeCloseTo(0.85, 10)
    expect(skew.kappa).toBeLessThan(0.3)

    const perfect3 = cohenKappa([
      [10, 0, 0],
      [0, 12, 0],
      [0, 0, 8],
    ])
    expect(perfect3.kappa).toBeCloseTo(1, 10)
    expect(perfect3.weightedKappa).toBeCloseTo(1, 10)
    expect(perfect3.interpretationJa).toBe('ほぼ完全一致')
  })

  it('handles zero-variance and empty degenerate confusion matrices without emitting agreement labels', () => {
    const deg2 = cohenKappa([
      [10, 0],
      [0, 0],
    ])
    expect(deg2.valid).toBe(false)
    expect(Number.isFinite(deg2.kappa)).toBe(true)
    expect(Number.isFinite(deg2.se)).toBe(true)
    expect(deg2.weightedKappa).toBeNull()
    expect(deg2.interpretationJa).toBe('—')

    const deg3 = cohenKappa([
      [10, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
    expect(deg3.valid).toBe(false)
    expect(deg3.weightedKappa).toBeNull()
    expect(deg3.interpretationJa).toBe('—')

    const empty = cohenKappa([
      [0, 0],
      [0, 0],
    ])
    expect(empty.valid).toBe(false)
    expect(empty.interpretationJa).toBe('—')
  })
})

describe('Cronbach alpha reverse-item experiment', () => {
  it('detects an unreversed reverse-coded item via negative item-total correlation and alpha-if-deleted', () => {
    const clean = [
      [5, 5, 4, 5],
      [4, 4, 4, 5],
      [4, 3, 4, 4],
      [3, 4, 3, 3],
      [3, 3, 2, 3],
      [2, 2, 3, 2],
      [2, 1, 2, 2],
      [1, 2, 1, 1],
    ]
    const revCol = [1, 2, 2, 3, 3, 4, 4, 5]
    const withUnreversed = clean.map((row, i) => [...row, revCol[i]])
    const withReversed = clean.map((row, i) => [...row, 6 - revCol[i]])

    const rClean = itemTotalCorrelations(clean)
    const rBad = itemTotalCorrelations(withUnreversed)
    const rFixed = itemTotalCorrelations(withReversed)

    expect(rClean.alpha).toBeGreaterThan(0.9)
    expect(rBad.alpha).toBeLessThan(0.7)
    expect(rBad.items[4].correctedItemTotal).toBeLessThan(0)
    expect(rBad.items[4].alphaIfDeleted).toBeCloseTo(rClean.alpha, 10)
    expect(rFixed.alpha).toBeGreaterThan(0.9)
  })
})
