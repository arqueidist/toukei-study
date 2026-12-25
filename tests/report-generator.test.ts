import { describe, expect, it } from 'vitest'
import {
  fmtBounded,
  fmtPClause,
  fmtUnbounded,
  generateReport,
  REPORT_METHODS,
  REPORT_PRESETS,
  validateReportInput,
  type ReportMethodId,
} from '../src/lib/report-generator'

describe('APA 7th formatting helpers', () => {
  it('formats bounded statistics without leading zero and unbounded statistics with leading zero', () => {
    expect(fmtBounded(0.45)).toBe('.45')
    expect(fmtBounded(-0.42)).toBe('-.42')
    expect(fmtBounded(0)).toBe('.00')
    expect(fmtBounded(-0.0001)).toBe('.00')
    expect(fmtBounded(1)).toBe('1.00')

    expect(fmtUnbounded(0.45)).toBe('0.45')
    expect(fmtUnbounded(-0.32)).toBe('-0.32')
    expect(fmtUnbounded(-0)).toBe('0.00')

    expect(fmtPClause(0.0002)).toBe('p < .001')
    expect(fmtPClause(0.001)).toBe('p = .001')
    expect(fmtPClause(0.034)).toBe('p = .034')
    expect(fmtPClause(0.05)).toBe('p = .050')
  })
})

describe('generateReport across all 10 academic methods', () => {
  it('generates valid Japanese kiyo sentences, APA 7th sentences, and symbol breakdowns for every method', () => {
    expect(REPORT_METHODS).toHaveLength(10)

    for (const meta of REPORT_METHODS) {
      const id = meta.id as ReportMethodId
      const result = generateReport(id, REPORT_PRESETS[id] as never)

      expect(result.method).toBe(id)
      expect(result.jaSentence.trim().endsWith('。')).toBe(true)
      expect(result.apaSentence.trim().endsWith('.')).toBe(true)
      expect(result.symbols.length).toBeGreaterThanOrEqual(3)

      for (const sym of result.symbols) {
        expect(sym.symbol.trim()).toBeTruthy()
        expect(sym.value.trim()).toBeTruthy()
        expect(sym.termJa.trim()).toBeTruthy()
        expect(sym.meaningZh.trim()).toBeTruthy()
      }

      if (id === 'cohen-kappa' || id === 'cronbach-alpha') {
        expect(result.significant).toBeNull()
      } else {
        expect(typeof result.significant).toBe('boolean')
      }
    }
  })

  it('enforces APA leading-zero and p < .001 rules in generated prose', () => {
    const tRep = generateReport('independent-t', {
      ...REPORT_PRESETS['independent-t'],
      t: 0.85,
      d: 0.28,
      p: 0.0004,
    })
    expect(tRep.apaSentence).toContain('t(38) = 0.85, p < .001, d = 0.28')
    expect(tRep.jaSentence).toContain('t(38) = 0.85, p < .001, d = 0.28')

    const nonSig = generateReport('independent-t', {
      ...REPORT_PRESETS['independent-t'],
      p: 0.246,
    })
    expect(nonSig.significant).toBe(false)
    expect(nonSig.jaSentence).toContain('有意な差は認められなかった')
    expect(nonSig.jaSentence).toContain('p = .246')
    expect(nonSig.apaSentence).toContain('no statistically significant difference')

    const corr = generateReport('correlation', {
      ...REPORT_PRESETS.correlation,
      corrType: 'spearman',
      r: -0.63,
      n: 30,
      p: 0.0002,
    })
    expect(corr.apaSentence).toContain('rs(28) = -.63, p < .001')
    expect(corr.jaSentence).toContain('負の相関')

    const chi = generateReport('chi-square', REPORT_PRESETS['chi-square'])
    expect(chi.apaSentence).toContain('χ²(1, N = 120) = 9.84, p = .002, V = .29')

    const kappa = generateReport('cohen-kappa', REPORT_PRESETS['cohen-kappa'])
    expect(kappa.apaSentence).toContain('κ = .77, 95% CI [.64, .91]')
    expect(kappa.jaSentence).toContain('かなりの一致')

    const alpha = generateReport('cronbach-alpha', REPORT_PRESETS['cronbach-alpha'])
    expect(alpha.apaSentence).toContain('α = .84')
    expect(alpha.jaSentence).toContain('α = .84')
  })

  it('only asserts low expected cell counts in Fisher reports when explicitly checked', () => {
    const neutral = generateReport('fisher-exact', {
      ...REPORT_PRESETS['fisher-exact'],
      hasLowExpected: false,
    })
    expect(neutral.jaSentence).not.toContain('期待度数が 5 未満')
    expect(neutral.apaSentence).not.toContain('expected cell counts were below 5')
    expect(neutral.jaSentence).toContain('フィッシャーの正確確率検定を行った結果')
    expect(neutral.apaSentence).toContain("Fisher's exact test was conducted")

    const withReason = generateReport('fisher-exact', {
      ...REPORT_PRESETS['fisher-exact'],
      hasLowExpected: true,
    })
    expect(withReason.jaSentence).toContain('期待度数が 5 未満のセルが含まれたため')
    expect(withReason.apaSentence).toContain('Because expected cell counts were below 5')
  })

  it('rejects out-of-range, empty, or inconsistent numeric inputs before report generation', () => {
    for (const meta of REPORT_METHODS) {
      const id = meta.id as ReportMethodId
      expect(validateReportInput(id, REPORT_PRESETS[id] as never).valid, id).toBe(true)
    }

    const negP = validateReportInput('independent-t', {
      ...REPORT_PRESETS['independent-t'],
      p: -0.05,
      sd1: -1,
    })
    expect(negP.valid).toBe(false)
    expect(negP.errors.p).toContain('0 到 1')
    expect(negP.errors.sd1).toContain('不能小于 0')

    const badDraft = validateReportInput('correlation', REPORT_PRESETS.correlation, {
      'correlation:r': '1.5',
      'correlation:n': '',
    })
    expect(badDraft.valid).toBe(false)
    expect(badDraft.errors.r).toContain('-1 到 1')
    expect(badDraft.errors.n).toContain('有效数字')

    const invertedCi = validateReportInput('cohen-kappa', {
      ...REPORT_PRESETS['cohen-kappa'],
      ciLow: 0.9,
      ciHigh: 0.5,
    })
    expect(invertedCi.valid).toBe(false)
    expect(invertedCi.errors.ciHigh).toContain('不能大于')
  })
})
