import { expect, it } from 'vitest'
import labs from '../src/data/generated-spss-labs.json'
import { LESSONS } from '../src/data/lessons'
import { QUIZZES } from '../src/data/quizzes'
import { GLOSSARY } from '../src/data/glossary'
import { COUNTS, DEFAULT_LAB_ID, DEFAULT_LESSON_ID } from '../src/data/meta'
import { chiSquareCdf, fCdf, oneWayAnova, tTwoTailedP } from '../src/lib/stats'

const stages = [1, 2, 3]
function unique(items: { id: string }[]) {
  expect(new Set(items.map(i => i.id)).size).toBe(items.length)
  for (const item of items) expect(item.id.trim()).toBeTruthy()
}

it('keeps lightweight meta counts and default IDs in sync with content datasets', () => {
  expect(COUNTS.lessons).toBe(LESSONS.length)
  expect(COUNTS.quizzes).toBe(QUIZZES.length)
  expect(COUNTS.labs).toBe(labs.length)
  expect(LESSONS[0].id).toBe(DEFAULT_LESSON_ID)
  expect(labs[0].id).toBe(DEFAULT_LAB_ID)
})

it('links the three stages to every lab and quiz', () => {
  unique(LESSONS)
  expect(LESSONS).toHaveLength(12)
  expect(stages.map(s => LESSONS.filter(l => l.stage === s).length)).toEqual([3, 5, 4])
  for (const item of [...labs, ...QUIZZES])
    expect(LESSONS.find(l => l.id === item.lessonId)?.stage).toBe(item.stage)
  for (const lesson of LESSONS) {
    expect([3, 4]).toContain(QUIZZES.filter(q => q.lessonId === lesson.id).length)
    for (const field of [
      lesson.whatIsZh,
      lesson.analogyZh,
      lesson.formula.expr,
      lesson.readingGuideZh,
      lesson.methodTipZh,
      lesson.pitfallsZh.join(''),
      lesson.sections.map(s => s.bodyZh).join(''),
    ])
      expect(field.trim(), lesson.id).toBeTruthy()
    expect(lesson.whenToUseZh.length, lesson.id).toBeGreaterThanOrEqual(2)
    expect(lesson.formula.symbols.length, lesson.id).toBeGreaterThanOrEqual(3)
    expect(lesson.workedExamples.length, lesson.id).toBeGreaterThanOrEqual(2)
    for (const ex of lesson.workedExamples) {
      expect(ex.labelZh.trim() && ex.scenarioZh.trim() && ex.hintZh.trim() && ex.answerZh.trim(), lesson.id).toBeTruthy()
      expect(ex.steps.length, `${lesson.id}:${ex.labelZh}`).toBeGreaterThanOrEqual(2)
      for (const step of ex.steps) {
        expect(step.labelZh.trim() && step.calcZh.trim() && step.whyZh.trim(), lesson.id).toBeTruthy()
      }
      if (ex.dataTable) {
        for (const row of ex.dataTable.rows) expect(row).toHaveLength(ex.dataTable.headers.length)
      }
    }
    expect(lesson.confusions.length, lesson.id).toBeGreaterThanOrEqual(2)
    for (const c of lesson.confusions) {
      expect(c.left.trim() && c.right.trim() && c.diffZh.trim(), lesson.id).toBeTruthy()
    }
  }
})

it('keeps Chinese help separate from Japanese questions and tables', () => {
  unique(QUIZZES)
  expect(QUIZZES.length).toBeGreaterThanOrEqual(42)
  for (const q of QUIZZES) {
    expect(q.hintZh.trim() && q.explanationZh.trim()).toBeTruthy()
    expect(q.optionsJa.length).toBeGreaterThanOrEqual(2)
    expect(new Set(q.optionsJa).size).toBe(q.optionsJa.length)
    expect(Number.isInteger(q.correctIndex)).toBe(true)
    expect(q.correctIndex).toBeGreaterThanOrEqual(0)
    expect(q.correctIndex).toBeLessThan(q.optionsJa.length)
    for (const value of [q.stemJa, ...q.optionsJa]) expect(value.trim()).toBeTruthy()
    const { versionNoteZh, ...ja } = q.table ?? {}
    expect(JSON.stringify([q.stemJa, q.optionsJa, ja]), q.id).not.toMatch(/[的这那们吗么为与把被将应该回归变量显著残差均值方差]/)
    if (!q.table) continue
    const { rows, headers, headerGroups } = q.table
    for (const row of rows) expect(row).toHaveLength(headers.length)
    if (headerGroups) expect(headerGroups.reduce((n, g) => n + g.span, 0)).toBe(headers.length)
    if (q.lessonId === 't-test')
      expect(versionNoteZh).toMatch(/26.*有意確率 \(両側\).*27\+.*片側 p.*両側 p/)
  }
})

it('covers the glossary with distinct entries and lookup labels', () => {
  unique(GLOSSARY)
  expect(GLOSSARY.length).toBeGreaterThanOrEqual(96)
  expect(new Set(GLOSSARY.map(g => g.termJa)).size).toBe(GLOSSARY.length)
  expect(new Set(GLOSSARY.map(g => g.stage))).toEqual(new Set(stages))
  for (const g of GLOSSARY) {
    for (const value of [g.category, g.termJa, g.termZh, g.reading, g.explanationZh, g.spssLabel])
      expect(value.trim()).toBeTruthy()
    expect(typeof g.core).toBe('boolean')
  }
})

const tables = QUIZZES.flatMap(q => q.table ? [q.table] : [])
function data(title: string) {
  const matches = tables.filter(t => t.titleJa === title)
  expect(matches.length, title).toBeGreaterThan(0)
  for (const t of matches) expect(t.rows).toEqual(matches[0].rows)
  return matches[0].rows.map(row => row.map(Number))
}
function near(actual: number, expected: number, tolerance = .02) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tolerance)
}

it('checks group summaries, paired scores, coefficients and two-sided probabilities', () => {
  const groups = data('グループ別の記述統計')
  const [[, n, a, sd], [, m, b, sd2]] = groups
  for (const [, size, , s, se] of groups) near(se, s / Math.sqrt(size))
  const [[, diff, se, , df]] = data('独立サンプルの検定')
  near(diff, a - b)
  near(se, Math.sqrt((sd ** 2 / n) + (sd2 ** 2 / m)))
  expect(df).toBe(n + m - 2)
  const [[, , pairedSe, , pairedDf]] = data('対応サンプルの検定')
  near(pairedSe, 4 / Math.sqrt(16))
  expect(pairedDf).toBe(15)
  for (const title of ['独立サンプルの検定', '対応サンプルの検定', '係数']) {
    for (const [, B, error, t, degrees, p] of data(title)) {
      near(t, B / error)
      near(p, tTwoTailedP(t, degrees), .00005)
    }
  }
})

it('reconciles sums of squares, degrees of freedom, F, p and Tukey HSD', () => {
  for (const title of ['分散分析', 'モデルの分散分析']) {
    const [[, ss, d, ms, f, p], [, error, e, mse], [, total, df]] = data(title)
    expect(df).toBe(d + e)
    near(total, ss + error)
    near(ms, ss / d)
    near(mse, error / e)
    near(f, ms / mse)
    near(p, 1 - fCdf(f, d, e), .00005)
    if (title === '分散分析') {
      expect([d, e, ss, error]).toEqual([2, 6, 26, 6])
      const pairs = oneWayAnova([[1,2,3], [2,3,4], [5,6,7]]).pairwise
      data('多重比較').forEach(([, , diff, se, prob], i) => {
        near(diff, pairs[i].diff)
        near(se, pairs[i].se)
        near(prob, pairs[i].tukeyP, .00005)
      })
    } else {
      const [[r, r2, adjusted]] = data('モデルの要約')
      near(r ** 2, r2)
      near(r2, ss / total)
      near(adjusted, 1 - (1 - ss / total) * df / e)
      const coefficients = data('係数')
      // The table omits the intercept and uses orthogonal predictors (VIF = 1).
      expect(coefficients).toHaveLength(d)
      for (const [, , , t, degrees, , beta, vif] of coefficients) {
        expect(degrees).toBe(e)
        expect(vif).toBe(1)
        near(beta, t * Math.sqrt(mse / total), .0001)
      }
      near(coefficients.reduce((sum, row) => sum + row[3] ** 2 * mse, 0), ss)
    }
  }
})

it('checks both margins, Pearson chi-square and correlation significance', () => {
  for (const table of tables.filter(t => t.headers.at(-1) === '合計')) {
    const rows = table.rows.map(row => row.slice(1).map(Number))
    for (const [a,b,total] of rows) expect(a+b).toBe(total)
    rows[2].forEach((total,i) => expect(rows[0][i]+rows[1][i]).toBe(total))
  }
  const [[,a,b], [,c,d], [,,,n]] = data('会員区分と継続のクロス表')
  expect((a+b)*(a+c)/n).toBe(32)
  const [[x, df, p]] = data('カイ二乗検定')
  near(x, n * (a*d-b*c)**2 / ((a+b)*(c+d)*(a+c)*(b+d)))
  expect(df).toBe(1)
  near(p, 1 - chiSquareCdf(x, df), .00005)
  const [[,one,r], [,mirror,unit]] = data('相関係数')
  expect([one,mirror,unit]).toEqual([1,r,1])
  const [[rho,size,prob]] = data('相関の検定')
  expect(rho).toBe(r)
  near(prob, tTwoTailedP(r * Math.sqrt((size-2)/(1-r*r)), size-2), .00005)
})

it('distinguishes all responses from valid responses and checks the order example', () => {
  const [cash, card, missing, total] = data('決済手段の度数分布表')
  expect(cash[1] + card[1] + missing[1]).toBe(total[1])
  for (const row of [cash, card, missing]) near(row[2], 100 * row[1] / total[1])
  for (const row of [cash, card]) near(row[3], 100 * row[1] / (total[1] - missing[1]))
  const amounts = data('注文履歴（抜粋）').map(row => row[2]).sort((a, b) => a - b)
  expect(amounts[2]).toBe(800)
  expect(amounts.reduce((a, b) => a + b) / amounts.length).toBe(2000)
})

it('reproduces alpha before and after deleting each item', () => {
  // Equal item variances. The three service items correlate at .6,
  // and each correlates with the location item at 21/115.
  const alpha = (k: number, r: number) => k * r / (1 + (k - 1) * r)
  const [[overall, count]] = data('信頼性統計')
  const items = data('項目合計統計')
  expect(count).toBe(4)
  expect(items).toHaveLength(count)
  near(overall, alpha(4, (.6 + 21/115) / 2), .0005)
  items.forEach(([, value], i) =>
    near(value, alpha(3, i === 3 ? .6 : (.6 + 2 * 21/115) / 3), .0005))
})
