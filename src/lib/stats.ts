type Vec = number[]
type Matrix = Vec[]
const { sqrt, abs, exp, log, PI, max, min } = Math
const sum = (a: Vec) => a.reduce((s, x) => s + x, 0)
const div = (a: number, b: number) => (Number.isFinite(a / b) ? a / b : 0)
const mean = (a: Vec) => (a.length && a.every((x) => x === a[0]) ? a[0] : div(sum(a), a.length))
const center = (a: Vec) => {
  const m = mean(a)
  return a.map((x) => x - m)
}
const dot = (a: Vec, b: Vec) => sum(a.map((x, i) => x * b[i]))
const ss = (a: Vec) => dot(a, a)
const columns = (m: Matrix) => m[0]?.map((_, i) => m.map((r) => r[i])) ?? []
const prob = (x: number) => max(0, min(1, x))

// Lanczos approximation, positive arguments only.
function lg(z: number): number {
  if (z < 0.5) return log(PI / Math.sin(PI * z)) - lg(1 - z)
  const c = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
    12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ]
  const t = z + 6.5
  return (
    0.5 * log(2 * PI) +
    (z - 0.5) * log(t) -
    t +
    log(c.reduce((s, v, i) => s + v / (z + i), 0.9999999999998099))
  )
}
const safe = (x: number) => (abs(x) < 1e-290 ? 1e-290 : x)
function beta(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return prob(x)
  if (x > (a + 1) / (a + b + 2)) return 1 - beta(1 - x, b, a)
  let c = 1,
    d = 1 / safe(1 - ((a + b) * x) / (a + 1)),
    h = d
  for (let i = 1; i <= 500; i++) {
    const u = a + 2 * i
    const old = h
    for (const v of [
      (i * (b - i) * x) / ((u - 1) * u),
      (-(a + i) * (a + b + i) * x) / (u * (u + 1)),
    ]) {
      c = safe(1 + v / c)
      d = 1 / safe(1 + v * d)
      h *= c * d
    }
    if (abs(h - old) < 1e-15 * abs(h)) break
  }
  return prob((exp(lg(a + b) - lg(a) - lg(b) + a * log(x) + b * Math.log1p(-x)) * h) / a)
}
// Upper incomplete gamma via series near zero and continued fraction in the tail.
function gammaQ(a: number, x: number) {
  if (a <= 0 || x <= 0) return 1
  if (!Number.isFinite(x)) return 0
  const scale = exp(a * log(x) - x - lg(a))
  if (x < a + 1) {
    let v = 1 / a,
      s = v
    for (let i = 1; i < 10000; i++) {
      v *= x / (a + i)
      s += v
      if (v < s * 1e-16) break
    }
    return prob(1 - scale * s)
  }
  let b = x + 1 - a,
    c = 1e290,
    d = 1 / b,
    h = d
  for (let i = 1; i < 10000; i++) {
    const v = i * (a - i)
    b += 2
    c = safe(b + v / c)
    d = 1 / safe(b + v * d)
    h *= c * d
    if (abs(c * d - 1) < 1e-15) break
  }
  return prob(scale * h)
}
export const normalPdf = (x: number, mean = 0, sd = 1) =>
  sd > 0 ? div(exp(-0.5 * ((x - mean) / sd) ** 2), sd * sqrt(2 * PI)) : 0
export function normalCdf(z: number) {
  const tail = gammaQ(0.5, (z * z) / 2) / 2
  return z < 0 ? tail : 1 - tail
}
export const tTwoTailedP = (t: number, df: number) =>
  df > 0 ? beta(df / (df + t * t), df / 2, 0.5) : 1
const fP = (f: number, a: number, b: number) =>
  a > 0 && b > 0 ? beta(b / (b + a * f), b / 2, a / 2) : 1
export const tCdf = (t: number, df: number) => 0.5 + (Math.sign(t) * (1 - tTwoTailedP(t, df))) / 2
export const fCdf = (f: number, a: number, b: number) => 1 - fP(max(0, f), a, b)
export const chiSquareCdf = (x: number, df: number) => 1 - gammaQ(df / 2, x / 2)

export function descriptiveStats(xs: Vec) {
  const a = [...xs].sort((x, y) => x - y),
    n = a.length
  const quantile = (p: number) => {
    const pos = max(0, min(n - 1, (n + 1) * p - 1)),
      i = Math.floor(pos)
    return n ? a[i] + (pos - i) * ((a[i + 1] ?? a[i]) - a[i]) : 0
  }
  const counts = new Map<number, number>()
  let mode = 0,
    best = 0
  for (const x of a) {
    const v = (counts.get(x) ?? 0) + 1
    counts.set(x, v)
    if (v > best) {
      mode = x
      best = v
    }
  }
  const variance = n > 1 ? ss(center(a)) / (n - 1) : 0,
    sd = sqrt(variance)
  return {
    n,
    mean: mean(a),
    median: quantile(0.5),
    mode,
    variance,
    sd,
    se: div(sd, sqrt(n)),
    min: a[0] ?? 0,
    max: a[n - 1] ?? 0,
    q1: quantile(0.25),
    q3: quantile(0.75),
    iqr: quantile(0.75) - quantile(0.25),
  }
}
function testT(diff: number, se: number, df: number) {
  const t = div(diff, se)
  return { diff, se, df: max(0, df), t, p: tTwoTailedP(t, df), valid: se > 0 && df > 0 }
}
export function pairedTTest(before: Vec, after: Vec) {
  const d = descriptiveStats(before.slice(0, after.length).map((x, i) => x - after[i]))
  return { ...d, ...testT(d.mean, d.se, d.n - 1) }
}
function anovaBase(groups: Matrix) {
  const all = groups.flat(),
    m = mean(all),
    df1 = max(0, groups.length - 1),
    df2 = max(0, all.length - groups.length)
  const between = sum(groups.map((g) => g.length * (mean(g) - m) ** 2)),
    within = sum(groups.map((g) => ss(center(g))))
  const msBetween = div(between, df1),
    msWithin = div(within, df2),
    f = div(msBetween, msWithin)
  return {
    between,
    within,
    df1,
    df2,
    msBetween,
    msWithin,
    f,
    p: fP(f, df1, df2),
    etaSquared: div(between, between + within),
    valid: msWithin > 0 && df1 > 0,
  }
}
export function independentTTest(a: Vec, b: Vec) {
  const [x, y] = [a, b].map(descriptiveStats),
    diff = x.mean - y.mean,
    df = x.n + y.n - 2
  const u = div(x.variance, x.n),
    v = div(y.variance, y.n)
  const enough = x.n >= 2 && y.n >= 2
  const pooled = div((x.n - 1) * x.variance + (y.n - 1) * y.variance, df)
  return {
    groups: [x, y],
    levene: anovaBase([a, b].map((g) => center(g).map(abs))),
    student: testT(diff, enough ? sqrt(pooled * (1 / x.n + 1 / y.n)) : 0, df),
    welch: testT(
      diff,
      enough ? sqrt(u + v) : 0,
      div((u + v) ** 2, div(u * u, x.n - 1) + div(v * v, y.n - 1)),
    ),
  }
}
export function chiSquareIndependence(m: Matrix) {
  const rows = m.map(sum),
    cols = columns(m).map(sum),
    n = sum(rows)
  const expected = rows.map((r) => cols.map((c) => div(r * c, n)))
  let chi2 = 0
  const adjustedResiduals = expected.map((row, i) =>
    row.map((e, j) => {
      const d = m[i][j] - e
      chi2 += div(d * d, e)
      return div(d, sqrt(e * (1 - div(rows[i], n)) * (1 - div(cols[j], n))))
    }),
  )
  const r = max(0, rows.filter(Boolean).length - 1),
    c = max(0, cols.filter(Boolean).length - 1),
    df = r * c
  return {
    rows,
    cols,
    n,
    expected,
    adjustedResiduals,
    chi2,
    df,
    p: gammaQ(df / 2, chi2 / 2),
    v: sqrt(div(chi2, n * min(r, c))),
  }
}

// Integrate the conditional normal range over sqrt(chi-square / df).
function integrate(lo: number, hi: number, n: number, fn: (x: number) => number) {
  const h = (hi - lo) / n
  let s = fn(lo) + fn(hi)
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * fn(lo + i * h)
  return (s * h) / 3
}
function tukeyP(q: number, k: number, df: number) {
  if (!q || df <= 0) return 1
  if (k === 2) return tTwoTailedP(q / sqrt(2), df)
  const a = df / 2,
    c = log(2) + a * log(a) - lg(a),
    span = 10 / sqrt(df)
  const upper = min(1 + span, 20 / q),
    lower = max(0, 1 - span)
  if (upper <= lower) return 0
  return prob(
    integrate(lower, upper, 240, (s) => {
      if (!s && df > 1) return 0
      const density = exp(c + (df - 1) * log(s || 1) - a * s * s)
      const w = q * s
      // Condition on the minimum and subtract the event that all others lie within w.
      return (
        density *
        k *
        integrate(-10, 10, 200, (x) => {
          const u = normalCdf(-x),
            v = normalCdf(-x - w)
          return normalPdf(x) * (u ** (k - 1) - (u - v) ** (k - 1))
        })
      )
    }),
  )
}
export function oneWayAnova(groups: Matrix) {
  const r = anovaBase(groups),
    k = groups.length
  const pairwise = groups.flatMap((g, i) =>
    groups.slice(i + 1).map((h, j) => {
      const diff = mean(g) - mean(h),
        se = sqrt(r.msWithin * (div(1, g.length) + div(1, h.length)))
      const t = div(diff, se)
      return {
        i,
        j: i + j + 1,
        diff,
        se,
        bonferroniP: min(1, ((k * (k - 1)) / 2) * tTwoTailedP(t, r.df2)),
        tukeyP: tukeyP(abs(t) * sqrt(2), k, r.df2),
      }
    }),
  )
  return { ...r, pairwise }
}
export function pearsonCorr(x: Vec, y: Vec) {
  const a = center(x),
    b = center(y)
  return max(-1, min(1, div(dot(a, b), sqrt(ss(a) * ss(b)))))
}
function ranks(x: Vec) {
  const order = x.map((_, i) => i).sort((i, j) => x[i] - x[j]),
    out: Vec = []
  for (let i = 0, j; i < x.length; i = j) {
    j = i + 1
    while (j < x.length && x[order[j]] === x[order[i]]) j++
    for (let k = i; k < j; k++) out[order[k]] = (i + j + 1) / 2
  }
  return out
}
export const spearmanCorr = (x: Vec, y: Vec) => pearsonCorr(ranks(x), ranks(y))

const identity = (n: number) =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j): number => +(i === j)))
function inverse(m: Matrix) {
  const n = m.length,
    id = identity(n),
    a = m.map((row, i) => row.concat(id[i]))
  for (let i = 0; i < n; i++) {
    let p = i
    for (let j = i + 1; j < n; j++) if (abs(a[j][i]) > abs(a[p][i])) p = j
    if (abs(a[p][i]) < 1e-12) return undefined
    ;[a[i], a[p]] = [a[p], a[i]]
    const pivot = a[i][i]
    a[i] = a[i].map((x) => x / pivot)
    for (let j = 0; j < n; j++) if (i !== j) a[j] = a[j].map((x, k) => x - a[j][i] * a[i][k])
  }
  return a.map((row) => row.slice(n))
}
const correlation = (cols: Matrix) => cols.map((x) => cols.map((y) => pearsonCorr(x, y)))
export function multipleRegression(X: Matrix, y: Vec, featureNames: string[] = []) {
  const cols = columns(X),
    n = y.length,
    k = cols.length,
    df = max(0, n - k - 1)
  const inv = inverse(correlation(cols)),
    means = cols.map(mean),
    norms = cols.map((x) => sqrt(ss(center(x))))
  const total = ss(center(y)),
    ry = cols.map((x) => pearsonCorr(x, y))
  const beta = cols.map((_, i) => (inv ? dot(inv[i], ry) : 0))
  const slopes = beta.map((b, i) => div(b * sqrt(total), norms[i]))
  const intercept = mean(y) - dot(slopes, means)
  const residuals = y.map((v, i) => v - intercept - dot(slopes, X[i] ?? []))
  const sse = ss(residuals),
    mse = div(sse, df),
    r2 = prob(div(total - sse, total))
  const offset = means.map((v, i) => div(v, norms[i]))
  const interceptVar =
    div(1, n) +
    (inv
      ? dot(
          offset,
          inv.map((row) => dot(row, offset)),
        )
      : 0)
  const coefficients = [intercept, ...slopes].map((b, j) => {
    const i = j - 1,
      vif = inv?.[i]?.[i] ?? 0
    const se = sqrt(max(0, mse * (j ? div(vif, norms[i] ** 2) : interceptVar))),
      t = div(b, se)
    return {
      name: j ? (featureNames[i] ?? 'X' + j) : '(定数)',
      b,
      se,
      beta: beta[i] ?? 0,
      t,
      p: tTwoTailedP(t, df),
      vif,
    }
  })
  // Suppress inference when no residual variance can be estimated.
  const valid = !!inv && !!df && total > 0 && sse > total * Number.EPSILON ** 2 * 100
  if (!valid)
    for (const c of coefficients) {
      c.t = 0
      c.p = 1
      c.se = 0
    }
  const f = valid ? div(total * r2, k * mse) : 0
  return {
    coefficients,
    residuals,
    sse,
    mse,
    r2,
    adjR2: total && df ? 1 - ((1 - r2) * (n - 1)) / df : 0,
    df,
    f,
    p: fP(f, k, df),
    valid,
  }
}
export function cronbachAlpha(m: Matrix) {
  const cols = columns(m)
  function alpha(items: Matrix) {
    const k = items.length,
      total = ss(center(columns(items).map(sum)))
    return total ? div(k, k - 1) * (1 - sum(items.map((x) => ss(center(x)))) / total) : 0
  }
  return {
    alpha: alpha(cols),
    alphaIfDeleted: cols.map((_, i) => alpha(cols.filter((_, j) => i !== j))),
  }
}

function rotate(rows: Matrix, i: number, j: number, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  for (const r of rows) {
    const x = r[i],
      y = r[j]
    r[i] = c * x + s * y
    r[j] = c * y - s * x
  }
}
function jacobi(a: Matrix) {
  const n = a.length,
    v = identity(n)
  for (let sweep = 0; sweep < 100; sweep++) {
    let changed = false
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        if (abs(a[i][j]) < 1e-13) continue
        changed = true
        const angle = 0.5 * Math.atan2(2 * a[i][j], a[i][i] - a[j][j])
        rotate(a, i, j, angle)
        rotate(v, i, j, angle)
        const rows = columns(a)
        rotate(rows, i, j, angle)
        a = columns(rows)
      }
    if (!changed) break
  }
  return columns(v)
    .map((vector, i) => ({ vector, value: max(0, a[i][i]) }))
    .sort((x, y) => y.value - x.value)
}
function varimax(load: Matrix) {
  const norms = load.map((r) => sqrt(ss(r))),
    k = load[0]?.length ?? 0
  const a = load.map((r, i) => r.map((x) => div(x, norms[i])))
  for (let sweep = 0; sweep < 100; sweep++) {
    let largest = 0
    for (let i = 0; i < k; i++)
      for (let j = i + 1; j < k; j++) {
        const u = center(a.map((r) => r[i] ** 2 - r[j] ** 2)),
          v = center(a.map((r) => 2 * r[i] * r[j]))
        const angle = 0.25 * Math.atan2(2 * dot(u, v), ss(u) - ss(v))
        rotate(a, i, j, angle)
        largest = max(largest, abs(angle))
      }
    if (largest < 1e-10) break
  }
  return a.map((r, i) => r.map((x) => x * norms[i]))
}
export function kmoAndFactorAnalysis(m: Matrix, numFactors: number) {
  const corr = correlation(columns(m)),
    inv = inverse(corr)
  let simple = 0,
    partial = 0
  inv?.forEach((r, i) =>
    r.slice(0, i).forEach((v, j) => {
      simple += corr[i][j] ** 2
      partial += div(v * v, r[i] * inv[j][j])
    }),
  )
  const eig = jacobi(corr),
    eigenvalues = eig.map((e) => e.value)
  const chosen = eig.slice(0, max(0, numFactors))
  const raw = corr.map((_, i) => chosen.map((e) => e.vector[i] * sqrt(e.value)))
  // Present the strongest loading as positive and order by rotated sums of squares.
  const rotated = columns(varimax(raw))
    .sort((a, b) => ss(b) - ss(a))
    .map((col) => {
      const peak = col.reduce((a, b) => (abs(a) > abs(b) ? a : b))
      return peak < 0 ? col.map((v) => -v) : col
    })
  return {
    kmo: div(simple, simple + partial),
    eigenvalues,
    loadings: columns(rotated),
    cumulativeVariance: div(sum(chosen.map((e) => e.value)), sum(eigenvalues)),
    valid: !!inv && simple > 0,
  }
}
export function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function kMeansCluster(m: Matrix, k: number, seed = 42) {
  const random = mulberry32(seed),
    centroids: Matrix = []
  const distance = (x: Vec, y: Vec) => ss(x.map((v, i) => v - y[i]))
  const distances = (x: Vec) => centroids.map((y) => distance(x, y))
  if (m.length && k > 0) centroids.push([...m[Math.floor(random() * m.length)]])
  while (centroids.length < min(k, m.length)) {
    const weights = m.map((x) => min(...distances(x)))
    let target = sum(weights) * random()
    const i = weights.findIndex((w) => (target -= w) < 0)
    if (i < 0) break
    centroids.push([...m[i]])
  }
  let labels: Vec = []
  for (let iter = 0; iter < 300 && centroids.length; iter++) {
    const next = m.map((x) => {
      const d = distances(x)
      return d.indexOf(min(...d))
    })
    if (next.every((v, i) => v === labels[i])) break
    labels = next
    centroids.forEach((_, i) => {
      const members = m.filter((_, j) => labels[j] === i)
      if (members.length) centroids[i] = columns(members).map(mean)
    })
  }
  return {
    centroids,
    labels,
    counts: centroids.map((_, i) => labels.filter((v) => v === i).length),
  }
}
