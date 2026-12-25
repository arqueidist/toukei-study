import { interpretKappaLandisKoch } from './stats'

export type ReportMethodId =
  | 'independent-t'
  | 'paired-t'
  | 'oneway-anova'
  | 'chi-square'
  | 'fisher-exact'
  | 'mann-whitney'
  | 'correlation'
  | 'regression'
  | 'cohen-kappa'
  | 'cronbach-alpha'

export interface ReportSymbolBreakdown {
  symbol: string
  value: string
  termJa: string
  meaningZh: string
  tipZh?: string
}

export interface GeneratedReport {
  method: ReportMethodId
  jaSentence: string
  apaSentence: string
  significant: boolean | null
  symbols: ReportSymbolBreakdown[]
}

export interface IndependentTInput {
  dvLabel: string
  dvLabelEn: string
  groupALabel: string
  groupALabelEn: string
  groupBLabel: string
  groupBLabelEn: string
  m1: number
  sd1: number
  m2: number
  sd2: number
  t: number
  df: number
  p: number
  d: number
  welch: boolean
  alpha: number
}

export interface PairedTInput {
  dvLabel: string
  dvLabelEn: string
  beforeLabel: string
  beforeLabelEn: string
  afterLabel: string
  afterLabelEn: string
  m1: number
  sd1: number
  m2: number
  sd2: number
  t: number
  df: number
  p: number
  d: number
  alpha: number
}

export interface OnewayAnovaInput {
  ivLabel: string
  ivLabelEn: string
  dvLabel: string
  dvLabelEn: string
  df1: number
  df2: number
  f: number
  p: number
  eta2: number
  postHocJa: string
  postHocEn: string
  alpha: number
}

export interface ChiSquareInput {
  rowVarLabel: string
  rowVarLabelEn: string
  colVarLabel: string
  colVarLabelEn: string
  n: number
  df: number
  chi2: number
  p: number
  cramersV: number
  alpha: number
}

export interface FisherExactInput {
  rowVarLabel: string
  rowVarLabelEn: string
  colVarLabel: string
  colVarLabelEn: string
  n: number
  p: number
  oddsRatio: number
  phi: number
  hasLowExpected?: boolean
  alpha: number
}

export interface MannWhitneyInput {
  dvLabel: string
  dvLabelEn: string
  groupALabel: string
  groupALabelEn: string
  groupBLabel: string
  groupBLabelEn: string
  med1: number
  iqr1: number
  n1: number
  med2: number
  iqr2: number
  n2: number
  u: number
  z: number
  p: number
  r: number
  alpha: number
}

export interface CorrelationInput {
  varXLabel: string
  varXLabelEn: string
  varYLabel: string
  varYLabelEn: string
  corrType: 'pearson' | 'spearman'
  r: number
  n: number
  p: number
  alpha: number
}

export interface RegressionInput {
  dvLabel: string
  dvLabelEn: string
  ivSummary: string
  ivSummaryEn: string
  r2: number
  adjR2: number
  f: number
  df1: number
  df2: number
  p: number
  keyPredictor: string
  keyPredictorEn: string
  keyB: number
  keyBeta: number
  keyP: number
  alpha: number
}

export interface CohenKappaInput {
  targetLabel: string
  targetLabelEn: string
  n: number
  po: number
  kappa: number
  ciLow: number
  ciHigh: number
}

export interface CronbachAlphaInput {
  scaleLabel: string
  scaleLabelEn: string
  itemCount: number
  n: number
  alphaValue: number
}

export interface ReportInputMap {
  'independent-t': IndependentTInput
  'paired-t': PairedTInput
  'oneway-anova': OnewayAnovaInput
  'chi-square': ChiSquareInput
  'fisher-exact': FisherExactInput
  'mann-whitney': MannWhitneyInput
  correlation: CorrelationInput
  regression: RegressionInput
  'cohen-kappa': CohenKappaInput
  'cronbach-alpha': CronbachAlphaInput
}

export interface ReportFieldHint {
  key: string
  labelZh: string
  type: 'text' | 'number' | 'checkbox' | 'select'
  step?: string
  min?: string
  max?: string
  spssHint: string
  jamoviHint: string
  options?: { value: string; label: string }[]
}

export interface ReportMethodMeta<K extends ReportMethodId = ReportMethodId> {
  id: K
  labelZh: string
  labelJa: string
  categoryZh: string
  preset: ReportInputMap[K]
  fields: ReportFieldHint[]
}

const cleanNum = (v: number) => (Number.isFinite(v) ? (Math.abs(v) < 1e-12 ? 0 : v) : 0)

/** Format unbounded statistics WITH leading zero (APA 7th: t, F, χ², U, z, d, M, SD, B, OR). */
export function fmtUnbounded(v: number, digits = 2): string {
  const n = cleanNum(v)
  const fixed = n.toFixed(digits)
  return fixed === `-0.${'0'.repeat(digits)}` || fixed === '-0' ? (0).toFixed(digits) : fixed
}

/** Format bounded statistics in [-1, 1] or [0, 1] WITHOUT leading zero (APA 7th: p, r, rs, R², η², α, κ, φ, V). */
export function fmtBounded(v: number, digits = 2): string {
  const n = cleanNum(v)
  const neg = n < 0
  const absFixed = Math.abs(n).toFixed(digits)
  if (Number(absFixed) === 0) return '.' + '0'.repeat(digits)
  const stripped = absFixed.startsWith('0.') ? absFixed.slice(1) : absFixed
  return (neg ? '-' : '') + stripped
}

/** Format APA 7th p-value clause ("p < .001" or "p = .034"). */
export function fmtPClause(pRaw: number): string {
  const p = Math.max(0, Math.min(1, cleanNum(pRaw)))
  if (p < 0.001) return 'p < .001'
  if (p >= 0.9995) return 'p = 1.000'
  return `p = ${fmtBounded(p, 3)}`
}

export function fmtPValueOnly(pRaw: number): string {
  const p = Math.max(0, Math.min(1, cleanNum(pRaw)))
  if (p < 0.001) return '< .001'
  if (p >= 0.9995) return '1.000'
  return fmtBounded(p, 3)
}

export function fmtDf(dfRaw: number): string {
  const df = Math.max(0, cleanNum(dfRaw))
  return Math.abs(df - Math.round(df)) < 1e-6 ? String(Math.round(df)) : fmtUnbounded(df, 2)
}

export const REPORT_PRESETS: ReportInputMap = {
  'independent-t': {
    dvLabel: '感謝表現の丁寧度スコア',
    dvLabelEn: 'politeness score of gratitude expressions',
    groupALabel: '上下関係群',
    groupALabelEn: 'the hierarchical group',
    groupBLabel: '親密友人群',
    groupBLabelEn: 'the close-friend group',
    m1: 4.35,
    sd1: 0.62,
    m2: 3.18,
    sd2: 0.74,
    t: 5.42,
    df: 38,
    p: 0.0002,
    d: 1.71,
    welch: false,
    alpha: 0.05,
  },
  'paired-t': {
    dvLabel: '統計読解テスト得点',
    dvLabelEn: 'statistics reading test scores',
    beforeLabel: '介入前',
    beforeLabelEn: 'pre-intervention',
    afterLabel: '介入後',
    afterLabelEn: 'post-intervention',
    m1: 62.4,
    sd1: 9.8,
    m2: 76.2,
    sd2: 8.5,
    t: -4.86,
    df: 24,
    p: 0.0001,
    d: 0.97,
    alpha: 0.05,
  },
  'oneway-anova': {
    ivLabel: 'SNS 媒体（LINE・X・Instagram）',
    ivLabelEn: 'SNS platform (LINE, X, Instagram)',
    dvLabel: '絵文字使用頻度',
    dvLabelEn: 'emoji usage frequency',
    df1: 2,
    df2: 57,
    f: 6.48,
    p: 0.003,
    eta2: 0.19,
    postHocJa: 'Tukey の多重比較の結果、LINE 群は X 群より有意に高かった（p = .002）。',
    postHocEn: 'Tukey HSD post-hoc comparisons showed LINE scored significantly higher than X (p = .002).',
    alpha: 0.05,
  },
  'chi-square': {
    rowVarLabel: '関係性（親密・疎遠）',
    rowVarLabelEn: 'relationship closeness',
    colVarLabel: '謝罪併用ストラテジーの有無',
    colVarLabelEn: 'use of apology-combined gratitude strategy',
    n: 120,
    df: 1,
    chi2: 9.84,
    p: 0.002,
    cramersV: 0.29,
    alpha: 0.05,
  },
  'fisher-exact': {
    rowVarLabel: '相手との関係（上司・友人）',
    rowVarLabelEn: 'interlocutor status (superior vs. friend)',
    colVarLabel: '敬体感謝の選択',
    colVarLabelEn: 'selection of polite gratitude forms',
    n: 20,
    p: 0.023,
    oddsRatio: 11.67,
    phi: 0.56,
    hasLowExpected: false,
    alpha: 0.05,
  },
  'mann-whitney': {
    dvLabel: '感謝メッセージの文字数',
    dvLabelEn: 'character length of gratitude messages',
    groupALabel: '友人向け群',
    groupALabelEn: 'messages to friends',
    groupBLabel: '目上向け群',
    groupBLabelEn: 'messages to superiors',
    med1: 6.5,
    iqr1: 3.25,
    n1: 10,
    med2: 18.0,
    iqr2: 6.75,
    n2: 10,
    u: 11.5,
    z: -2.91,
    p: 0.004,
    r: 0.65,
    alpha: 0.05,
  },
  correlation: {
    varXLabel: '日本語接触時間',
    varXLabelEn: 'Japanese exposure hours',
    varYLabel: '語用論的適切さ評定',
    varYLabelEn: 'pragmatic appropriateness rating',
    corrType: 'pearson',
    r: 0.54,
    n: 45,
    p: 0.0003,
    alpha: 0.05,
  },
  regression: {
    dvLabel: 'サービス満足度',
    dvLabelEn: 'service satisfaction',
    ivSummary: '接客丁寧さ・応答速度・価格納得感',
    ivSummaryEn: 'politeness, response speed, and price fairness',
    r2: 0.48,
    adjR2: 0.45,
    f: 18.24,
    df1: 3,
    df2: 56,
    p: 0.0001,
    keyPredictor: '接客丁寧さ',
    keyPredictorEn: 'politeness',
    keyB: 0.52,
    keyBeta: 0.46,
    keyP: 0.0004,
    alpha: 0.05,
  },
  'cohen-kappa': {
    targetLabel: 'SNS 感謝ストラテジー 3 分類アノテーション',
    targetLabelEn: '3-category SNS gratitude strategy annotation',
    n: 60,
    po: 0.85,
    kappa: 0.77,
    ciLow: 0.64,
    ciHigh: 0.91,
  },
  'cronbach-alpha': {
    scaleLabel: '日本語学習不安尺度',
    scaleLabelEn: 'Japanese learning anxiety scale',
    itemCount: 5,
    n: 48,
    alphaValue: 0.84,
  },
}

export const REPORT_METHODS: ReportMethodMeta[] = [
  {
    id: 'independent-t',
    labelZh: '独立样本 t 检验',
    labelJa: '独立サンプルの t 検定',
    categoryZh: '两组均值比较',
    preset: REPORT_PRESETS['independent-t'],
    fields: [
      { key: 'dvLabel', labelZh: '因变量（日文）', type: 'text', spssHint: '分析対象の従属変数名', jamoviHint: 'Dependent Variable' },
      { key: 'dvLabelEn', labelZh: '因变量（英文 APA）', type: 'text', spssHint: '英文変数名', jamoviHint: 'English DV name' },
      { key: 'groupALabel', labelZh: '组 A 名称（日文）', type: 'text', spssHint: 'グループ統計量の第 1 群', jamoviHint: 'Group 1 label' },
      { key: 'groupALabelEn', labelZh: '组 A 名称（英文）', type: 'text', spssHint: 'Group 1 English label', jamoviHint: 'Group 1 English' },
      { key: 'm1', labelZh: '组 A 均值 M₁', type: 'number', step: '0.01', spssHint: 'グループ統計量 → 平均値', jamoviHint: 'Group Descriptives → Mean' },
      { key: 'sd1', labelZh: '组 A 标准差 SD₁', type: 'number', step: '0.01', min: '0', spssHint: 'グループ統計量 → 標準偏差', jamoviHint: 'Group Descriptives → SD' },
      { key: 'groupBLabel', labelZh: '组 B 名称（日文）', type: 'text', spssHint: 'グループ統計量の第 2 群', jamoviHint: 'Group 2 label' },
      { key: 'groupBLabelEn', labelZh: '组 B 名称（英文）', type: 'text', spssHint: 'Group 2 English label', jamoviHint: 'Group 2 English' },
      { key: 'm2', labelZh: '组 B 均值 M₂', type: 'number', step: '0.01', spssHint: 'グループ統計量 → 平均値', jamoviHint: 'Group Descriptives → Mean' },
      { key: 'sd2', labelZh: '组 B 标准差 SD₂', type: 'number', step: '0.01', min: '0', spssHint: 'グループ統計量 → 標準偏差', jamoviHint: 'Group Descriptives → SD' },
      { key: 't', labelZh: 't 值', type: 'number', step: '0.01', spssHint: '独立サンプルの検定 → t 値', jamoviHint: 'Independent Samples T-Test → statistic' },
      { key: 'df', labelZh: '自由度 df', type: 'number', step: '0.01', min: '1', spssHint: '自由度（Welch 時は小数）', jamoviHint: 'df' },
      { key: 'p', labelZh: '双侧 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '26: 有意確率 (両側) / 27+: 両側 p', jamoviHint: 'p' },
      { key: 'd', labelZh: "效应量 Cohen's d", type: 'number', step: '0.01', spssHint: '27+: 独立サンプルの効果サイズ → Cohen の d', jamoviHint: 'Effect Size → Cohen\'s d' },
      { key: 'welch', labelZh: '使用 Welch 校正（等方差不成立）', type: 'checkbox', spssHint: '等分散を仮定しない行を読む場合', jamoviHint: '勾选 Welch\'s' },
    ],
  },
  {
    id: 'paired-t',
    labelZh: '配对样本 t 检验',
    labelJa: '対応のある t 検定',
    categoryZh: '前后测比较',
    preset: REPORT_PRESETS['paired-t'],
    fields: [
      { key: 'dvLabel', labelZh: '测量指标（日文）', type: 'text', spssHint: '変数名', jamoviHint: 'Measure name' },
      { key: 'dvLabelEn', labelZh: '测量指标（英文）', type: 'text', spssHint: 'English measure', jamoviHint: 'English measure' },
      { key: 'beforeLabel', labelZh: '前测/条件1（日文）', type: 'text', spssHint: '対応サンプルの統計量 1 行目', jamoviHint: 'Condition 1' },
      { key: 'beforeLabelEn', labelZh: '前测/条件1（英文）', type: 'text', spssHint: 'Condition 1 EN', jamoviHint: 'Condition 1 EN' },
      { key: 'm1', labelZh: '条件1 均值 M₁', type: 'number', step: '0.01', spssHint: '対応サンプルの統計量 → 平均値', jamoviHint: 'Descriptives → Mean' },
      { key: 'sd1', labelZh: '条件1 标准差 SD₁', type: 'number', step: '0.01', min: '0', spssHint: '対応サンプルの統計量 → 標準偏差', jamoviHint: 'Descriptives → SD' },
      { key: 'afterLabel', labelZh: '后测/条件2（日文）', type: 'text', spssHint: '対応サンプルの統計量 2 行目', jamoviHint: 'Condition 2' },
      { key: 'afterLabelEn', labelZh: '后测/条件2（英文）', type: 'text', spssHint: 'Condition 2 EN', jamoviHint: 'Condition 2 EN' },
      { key: 'm2', labelZh: '条件2 均值 M₂', type: 'number', step: '0.01', spssHint: '対応サンプルの統計量 → 平均値', jamoviHint: 'Descriptives → Mean' },
      { key: 'sd2', labelZh: '条件2 标准差 SD₂', type: 'number', step: '0.01', min: '0', spssHint: '対応サンプルの統計量 → 標準偏差', jamoviHint: 'Descriptives → SD' },
      { key: 't', labelZh: 't 值', type: 'number', step: '0.01', spssHint: '対応サンプルの検定 → t 値', jamoviHint: 'Paired Samples T-Test → statistic' },
      { key: 'df', labelZh: '自由度 df (n−1)', type: 'number', step: '1', min: '1', spssHint: '自由度', jamoviHint: 'df' },
      { key: 'p', labelZh: '双侧 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '26: 有意確率 (両側) / 27+: 両側 p', jamoviHint: 'p' },
      { key: 'd', labelZh: "效应量 Cohen's d", type: 'number', step: '0.01', spssHint: '対応サンプルの効果サイズ → Cohen の d', jamoviHint: 'Effect Size → Cohen\'s d' },
    ],
  },
  {
    id: 'oneway-anova',
    labelZh: '单因素方差分析',
    labelJa: '一元配置分散分析',
    categoryZh: '三组及以上均值比较',
    preset: REPORT_PRESETS['oneway-anova'],
    fields: [
      { key: 'ivLabel', labelZh: '分组自变量（日文）', type: 'text', spssHint: '因子名', jamoviHint: 'Grouping Variable' },
      { key: 'ivLabelEn', labelZh: '分组自变量（英文）', type: 'text', spssHint: 'Factor EN', jamoviHint: 'Factor EN' },
      { key: 'dvLabel', labelZh: '因变量（日文）', type: 'text', spssHint: '従属変数名', jamoviHint: 'Dependent Variable' },
      { key: 'dvLabelEn', labelZh: '因变量（英文）', type: 'text', spssHint: 'DV EN', jamoviHint: 'DV EN' },
      { key: 'df1', labelZh: '组间自由度 df₁', type: 'number', step: '1', min: '1', spssHint: '分散分析 → グループ間 → 自由度', jamoviHint: 'ANOVA → df1' },
      { key: 'df2', labelZh: '组内自由度 df₂', type: 'number', step: '1', min: '1', spssHint: '分散分析 → グループ内 → 自由度', jamoviHint: 'ANOVA → df2' },
      { key: 'f', labelZh: 'F 值', type: 'number', step: '0.01', min: '0', spssHint: '分散分析 → F 値', jamoviHint: 'ANOVA → F' },
      { key: 'p', labelZh: 'p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '分散分析 → 有意確率', jamoviHint: 'ANOVA → p' },
      { key: 'eta2', labelZh: '效应量 η²', type: 'number', step: '0.01', min: '0', max: '1', spssHint: 'ANOVA の効果サイズ → イータ 2 乗', jamoviHint: 'Effect Size → η²' },
      { key: 'postHocJa', labelZh: '事后多重比较补充句（日文，可选）', type: 'text', spssHint: '多重比較表（Tukey HSD 等）の結論', jamoviHint: 'Post-Hoc Tests summary' },
      { key: 'postHocEn', labelZh: '事后多重比较补充句（英文，可选）', type: 'text', spssHint: 'Post-hoc EN', jamoviHint: 'Post-hoc EN' },
    ],
  },
  {
    id: 'chi-square',
    labelZh: '卡方独立性检验',
    labelJa: '独立性のカイ二乗検定',
    categoryZh: '分类变量关联',
    preset: REPORT_PRESETS['chi-square'],
    fields: [
      { key: 'rowVarLabel', labelZh: '行变量（日文）', type: 'text', spssHint: 'クロス表の行変数', jamoviHint: 'Rows variable' },
      { key: 'rowVarLabelEn', labelZh: '行变量（英文）', type: 'text', spssHint: 'Row EN', jamoviHint: 'Row EN' },
      { key: 'colVarLabel', labelZh: '列变量（日文）', type: 'text', spssHint: 'クロス表の列変数', jamoviHint: 'Columns variable' },
      { key: 'colVarLabelEn', labelZh: '列变量（英文）', type: 'text', spssHint: 'Col EN', jamoviHint: 'Col EN' },
      { key: 'n', labelZh: '总样本量 N', type: 'number', step: '1', min: '1', spssHint: 'カイ二乗検定 → 有効なケースの数', jamoviHint: 'Contingency Tables → Total N' },
      { key: 'df', labelZh: '自由度 df', type: 'number', step: '1', min: '1', spssHint: 'Pearson のカイ 2 乗 → 自由度', jamoviHint: 'χ² Tests → df' },
      { key: 'chi2', labelZh: 'χ² 值', type: 'number', step: '0.01', min: '0', spssHint: 'Pearson のカイ 2 乗 → 値', jamoviHint: 'χ² Tests → Value' },
      { key: 'p', labelZh: 'p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '漸近有意確率 (両側)', jamoviHint: 'χ² Tests → p' },
      { key: 'cramersV', labelZh: "效应量 Cramér's V", type: 'number', step: '0.01', min: '0', max: '1', spssHint: '対称測度 → クレーマーの V', jamoviHint: 'Nominal → Cramer\'s V' },
    ],
  },
  {
    id: 'fisher-exact',
    labelZh: 'Fisher 精确检验',
    labelJa: 'フィッシャーの正確確率検定',
    categoryZh: '小样本 2×2 列联表',
    preset: REPORT_PRESETS['fisher-exact'],
    fields: [
      { key: 'rowVarLabel', labelZh: '行变量（日文）', type: 'text', spssHint: '2×2 クロス表の行変数', jamoviHint: 'Rows variable' },
      { key: 'rowVarLabelEn', labelZh: '行变量（英文）', type: 'text', spssHint: 'Row EN', jamoviHint: 'Row EN' },
      { key: 'colVarLabel', labelZh: '列变量（日文）', type: 'text', spssHint: '2×2 クロス表の列変数', jamoviHint: 'Columns variable' },
      { key: 'colVarLabelEn', labelZh: '列变量（英文）', type: 'text', spssHint: 'Col EN', jamoviHint: 'Col EN' },
      { key: 'n', labelZh: '总样本量 N', type: 'number', step: '1', min: '1', spssHint: '有効なケースの数', jamoviHint: 'Total N' },
      { key: 'p', labelZh: '精确双侧 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: 'Fisher の正確検定 → 正確有意確率 (両側)', jamoviHint: "Fisher's exact test → p" },
      { key: 'oddsRatio', labelZh: '优势比 OR', type: 'number', step: '0.01', min: '0', spssHint: 'リスク推定値 → オッズ比', jamoviHint: 'Comparative Measures → Odds ratio' },
      { key: 'phi', labelZh: '效应量 φ', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: '対称測度 → ファイ', jamoviHint: 'Nominal → Phi' },
      { key: 'hasLowExpected', labelZh: '期待度数 < 5 のセルあり（注明选用 Fisher 的原因）', type: 'checkbox', spssHint: 'クロス表の脚注で期待度数 5 未満を確認した場合のみチェック', jamoviHint: 'Check only if expected cell count < 5 is confirmed' },
    ],
  },
  {
    id: 'mann-whitney',
    labelZh: 'Mann-Whitney U 检验',
    labelJa: 'マン・ホイットニーの U 検定',
    categoryZh: '非参数两组比较',
    preset: REPORT_PRESETS['mann-whitney'],
    fields: [
      { key: 'dvLabel', labelZh: '因变量（日文）', type: 'text', spssHint: '検定変数名', jamoviHint: 'Dependent Variable' },
      { key: 'dvLabelEn', labelZh: '因变量（英文）', type: 'text', spssHint: 'DV EN', jamoviHint: 'DV EN' },
      { key: 'groupALabel', labelZh: '组 A 名称（日文）', type: 'text', spssHint: '第 1 群', jamoviHint: 'Group 1' },
      { key: 'groupALabelEn', labelZh: '组 A 名称（英文）', type: 'text', spssHint: 'Group 1 EN', jamoviHint: 'Group 1 EN' },
      { key: 'med1', labelZh: '组 A 中位数 Mdn₁', type: 'number', step: '0.1', spssHint: '記述統計 → 中央値', jamoviHint: 'Group Descriptives → Median' },
      { key: 'iqr1', labelZh: '组 A 四分位距 IQR₁', type: 'number', step: '0.1', min: '0', spssHint: '四分位範囲 (Q3 − Q1)', jamoviHint: 'Descriptives → IQR' },
      { key: 'n1', labelZh: '组 A 样本量 n₁', type: 'number', step: '1', min: '1', spssHint: 'ランク表 → 度数 N', jamoviHint: 'N (Group 1)' },
      { key: 'groupBLabel', labelZh: '组 B 名称（日文）', type: 'text', spssHint: '第 2 群', jamoviHint: 'Group 2' },
      { key: 'groupBLabelEn', labelZh: '组 B 名称（英文）', type: 'text', spssHint: 'Group 2 EN', jamoviHint: 'Group 2 EN' },
      { key: 'med2', labelZh: '组 B 中位数 Mdn₂', type: 'number', step: '0.1', spssHint: '記述統計 → 中央値', jamoviHint: 'Group Descriptives → Median' },
      { key: 'iqr2', labelZh: '组 B 四分位距 IQR₂', type: 'number', step: '0.1', min: '0', spssHint: '四分位範囲 (Q3 − Q1)', jamoviHint: 'Descriptives → IQR' },
      { key: 'n2', labelZh: '组 B 样本量 n₂', type: 'number', step: '1', min: '1', spssHint: 'ランク表 → 度数 N', jamoviHint: 'N (Group 2)' },
      { key: 'u', labelZh: 'U 统计量', type: 'number', step: '0.5', min: '0', spssHint: '検定統計量 → Mann-Whitney の U', jamoviHint: 'Mann-Whitney U → statistic' },
      { key: 'z', labelZh: 'Z 值', type: 'number', step: '0.01', spssHint: '検定統計量 → Z', jamoviHint: '可由小样本实验室或 SPSS 读出' },
      { key: 'p', labelZh: '双侧 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '漸近有意確率 (両側) または正確有意確率', jamoviHint: 'Mann-Whitney U → p' },
      { key: 'r', labelZh: '效应量 r (= |z|/√N)', type: 'number', step: '0.01', min: '0', max: '1', spssHint: '|Z| / √(n1+n2) 手算或用小样本实验室', jamoviHint: 'Effect Size（Rank biserial 或 r）' },
    ],
  },
  {
    id: 'correlation',
    labelZh: '相关分析（Pearson / Spearman）',
    labelJa: '相関分析',
    categoryZh: '双变量相关',
    preset: REPORT_PRESETS.correlation,
    fields: [
      {
        key: 'corrType',
        labelZh: '相关系数类型',
        type: 'select',
        spssHint: '2 変量相関で Pearson または Spearman を選択',
        jamoviHint: 'Correlation Matrix → Pearson / Spearman',
        options: [
          { value: 'pearson', label: 'Pearson 积差相关 (r)' },
          { value: 'spearman', label: 'Spearman 秩相关 (rs)' },
        ],
      },
      { key: 'varXLabel', labelZh: '变量 X（日文）', type: 'text', spssHint: '変数 1', jamoviHint: 'Variable 1' },
      { key: 'varXLabelEn', labelZh: '变量 X（英文）', type: 'text', spssHint: 'Var 1 EN', jamoviHint: 'Var 1 EN' },
      { key: 'varYLabel', labelZh: '变量 Y（日文）', type: 'text', spssHint: '変数 2', jamoviHint: 'Variable 2' },
      { key: 'varYLabelEn', labelZh: '变量 Y（英文）', type: 'text', spssHint: 'Var 2 EN', jamoviHint: 'Var 2 EN' },
      { key: 'r', labelZh: '相关系数 r / rs', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: '相関係数', jamoviHint: "Pearson's r / Spearman's rho" },
      { key: 'n', labelZh: '配对样本量 N', type: 'number', step: '1', min: '3', spssHint: '度数 N', jamoviHint: 'N (df = N − 2)' },
      { key: 'p', labelZh: '双侧 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '有意確率 (両側)', jamoviHint: 'p-value' },
    ],
  },
  {
    id: 'regression',
    labelZh: '多元线性回归',
    labelJa: '重回帰分析',
    categoryZh: '预测与影响因素',
    preset: REPORT_PRESETS.regression,
    fields: [
      { key: 'dvLabel', labelZh: '因变量（日文）', type: 'text', spssHint: '従属変数', jamoviHint: 'Dependent Variable' },
      { key: 'dvLabelEn', labelZh: '因变量（英文）', type: 'text', spssHint: 'DV EN', jamoviHint: 'DV EN' },
      { key: 'ivSummary', labelZh: '自变量一览（日文）', type: 'text', spssHint: '投入した独立変数群', jamoviHint: 'Covariates / Predictors' },
      { key: 'ivSummaryEn', labelZh: '自变量一览（英文）', type: 'text', spssHint: 'Predictors EN', jamoviHint: 'Predictors EN' },
      { key: 'r2', labelZh: '决定系数 R²', type: 'number', step: '0.01', min: '0', max: '1', spssHint: 'モデルの要約 → R 2 乗', jamoviHint: 'Model Fit Measures → R²' },
      { key: 'adjR2', labelZh: '调整后 R²', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: 'モデルの要約 → 調整済み R 2 乗', jamoviHint: 'Model Fit Measures → Adjusted R²' },
      { key: 'f', labelZh: '模型 F 值', type: 'number', step: '0.01', min: '0', spssHint: '分散分析 → 回帰 → F 値', jamoviHint: 'Overall Model Test → F' },
      { key: 'df1', labelZh: '回归自由度 df₁', type: 'number', step: '1', min: '1', spssHint: '分散分析 → 回帰 → 自由度', jamoviHint: 'Overall Model Test → df1' },
      { key: 'df2', labelZh: '残差自由度 df₂', type: 'number', step: '1', min: '1', spssHint: '分散分析 → 残差 → 自由度', jamoviHint: 'Overall Model Test → df2' },
      { key: 'p', labelZh: '模型 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '分散分析 → 有意確率', jamoviHint: 'Overall Model Test → p' },
      { key: 'keyPredictor', labelZh: '核心显著变量（日文）', type: 'text', spssHint: '係数表で注目する独立変数', jamoviHint: 'Key predictor' },
      { key: 'keyPredictorEn', labelZh: '核心显著变量（英文）', type: 'text', spssHint: 'Key predictor EN', jamoviHint: 'Key predictor EN' },
      { key: 'keyB', labelZh: '非标准化系数 B', type: 'number', step: '0.01', spssHint: '係数 → 非標準化係数 B', jamoviHint: 'Model Coefficients → Estimate' },
      { key: 'keyBeta', labelZh: '标准化系数 β', type: 'number', step: '0.01', spssHint: '係数 → 標準化係数 ベータ', jamoviHint: 'Stand. Estimate' },
      { key: 'keyP', labelZh: '该变量 p 值', type: 'number', step: '0.001', min: '0', max: '1', spssHint: '係数 → 有意確率', jamoviHint: 'Model Coefficients → p' },
    ],
  },
  {
    id: 'cohen-kappa',
    labelZh: '编码者一致率 Cohen’s κ',
    labelJa: 'コーエンの κ 係数',
    categoryZh: '语料标注信度',
    preset: REPORT_PRESETS['cohen-kappa'],
    fields: [
      { key: 'targetLabel', labelZh: '标注对象（日文）', type: 'text', spssHint: 'アノテーション対象の説明', jamoviHint: 'Coding task description' },
      { key: 'targetLabelEn', labelZh: '标注对象（英文）', type: 'text', spssHint: 'Coding task EN', jamoviHint: 'Coding task EN' },
      { key: 'n', labelZh: '双人共标样本数 N', type: 'number', step: '1', min: '1', spssHint: '有効なケースの数', jamoviHint: 'N' },
      { key: 'po', labelZh: '观察一致率 Po (0~1)', type: 'number', step: '0.01', min: '0', max: '1', spssHint: 'クロス表の対角合計 ÷ N', jamoviHint: '% Agreement ÷ 100' },
      { key: 'kappa', labelZh: 'κ 系数', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: '対称測度 → 一致の測度 カッパ → 値', jamoviHint: "Cohen's Kappa" },
      { key: 'ciLow', labelZh: '95% CI 下限', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: 'κ − 1.96 × 漸近標準誤差（可由实验室直接算）', jamoviHint: '95% CI Lower' },
      { key: 'ciHigh', labelZh: '95% CI 上限', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: 'κ + 1.96 × 漸近標準誤差', jamoviHint: '95% CI Upper' },
    ],
  },
  {
    id: 'cronbach-alpha',
    labelZh: '问卷信度 Cronbach’s α',
    labelJa: 'クロンバックの α 係数',
    categoryZh: '量表内部一致性',
    preset: REPORT_PRESETS['cronbach-alpha'],
    fields: [
      { key: 'scaleLabel', labelZh: '量表名称（日文）', type: 'text', spssHint: '尺度名', jamoviHint: 'Scale name' },
      { key: 'scaleLabelEn', labelZh: '量表名称（英文）', type: 'text', spssHint: 'Scale name EN', jamoviHint: 'Scale name EN' },
      { key: 'itemCount', labelZh: '题项数 k', type: 'number', step: '1', min: '2', spssHint: '信頼性統計 → 項目の数', jamoviHint: 'Number of items' },
      { key: 'n', labelZh: '有效样本量 N', type: 'number', step: '1', min: '2', spssHint: 'ケース処理の要約 → 有効 N', jamoviHint: 'Valid N' },
      { key: 'alphaValue', labelZh: 'Cronbach’s α 系数', type: 'number', step: '0.01', min: '-1', max: '1', spssHint: '信頼性統計 → Cronbach のアルファ', jamoviHint: "Scale Reliability Statistics → Cronbach's α" },
    ],
  },
]

export interface ReportValidationError {
  key: string
  labelZh: string
  message: string
}

export interface ReportValidationResult {
  valid: boolean
  errors: Record<string, string>
  errorList: ReportValidationError[]
}

export function validateReportInput<K extends ReportMethodId>(
  method: K,
  input: ReportInputMap[K],
  rawDrafts?: Record<string, string>,
): ReportValidationResult {
  const meta = REPORT_METHODS.find((m) => m.id === method)
  const errors: Record<string, string> = {}
  const errorList: ReportValidationError[] = []
  if (!meta) return { valid: true, errors, errorList }

  const record = input as unknown as Record<string, unknown>
  const parsedNumbers: Record<string, number> = {}

  for (const field of meta.fields) {
    if (field.type !== 'number') continue
    const draftKey = `${method}:${field.key}`
    const hasDraft = rawDrafts !== undefined && Object.hasOwn(rawDrafts, draftKey)
    let num: number
    if (hasDraft) {
      const raw = rawDrafts[draftKey].trim()
      if (!raw || !Number.isFinite(Number(raw))) {
        const message = `「${field.labelZh}」请输入有效数字`
        errors[field.key] = message
        errorList.push({ key: field.key, labelZh: field.labelZh, message })
        continue
      }
      num = Number(raw)
    } else {
      const val = record[field.key]
      if (typeof val !== 'number' || !Number.isFinite(val)) {
        const message = `「${field.labelZh}」请输入有效数字`
        errors[field.key] = message
        errorList.push({ key: field.key, labelZh: field.labelZh, message })
        continue
      }
      num = val
    }

    parsedNumbers[field.key] = num
    const hasMin = field.min !== undefined
    const hasMax = field.max !== undefined
    const minVal = hasMin ? Number(field.min) : -Infinity
    const maxVal = hasMax ? Number(field.max) : Infinity

    if (num < minVal || num > maxVal) {
      const rangeText =
        hasMin && hasMax
          ? `必须在 ${field.min} 到 ${field.max} 之间`
          : hasMin
            ? `不能小于 ${field.min}`
            : `不能大于 ${field.max}`
      const message = `「${field.labelZh}」${rangeText}（当前为 ${num}）`
      errors[field.key] = message
      errorList.push({ key: field.key, labelZh: field.labelZh, message })
    }
  }

  if (
    method === 'cohen-kappa' &&
    !errors.ciLow &&
    !errors.ciHigh &&
    Number.isFinite(parsedNumbers.ciLow) &&
    Number.isFinite(parsedNumbers.ciHigh) &&
    parsedNumbers.ciLow > parsedNumbers.ciHigh
  ) {
    const message = `「95% CI 下限」(${parsedNumbers.ciLow}) 不能大于「95% CI 上限」(${parsedNumbers.ciHigh})`
    errors.ciHigh = message
    errorList.push({ key: 'ciHigh', labelZh: '95% CI 上限', message })
  }

  return { valid: errorList.length === 0, errors, errorList }
}

export function generateReport<K extends ReportMethodId>(
  method: K,
  input: ReportInputMap[K],
): GeneratedReport {
  switch (method) {
    case 'independent-t': {
      const x = input as IndependentTInput
      const sig = x.p < (x.alpha || 0.05)
      const m1 = fmtUnbounded(x.m1),
        sd1 = fmtUnbounded(x.sd1),
        m2 = fmtUnbounded(x.m2),
        sd2 = fmtUnbounded(x.sd2)
      const tStr = fmtUnbounded(x.t),
        dfStr = fmtDf(x.df),
        pClause = fmtPClause(x.p),
        dStr = fmtUnbounded(x.d)
      const higherJa = x.m1 >= x.m2 ? x.groupALabel : x.groupBLabel
      const lowerJa = x.m1 >= x.m2 ? x.groupBLabel : x.groupALabel
      const testJa = x.welch ? 'ウェルチの t 検定' : '独立サンプルの t 検定'
      const jaSentence = sig
        ? `${x.dvLabel}について${x.groupALabel}（M = ${m1}, SD = ${sd1}）と${x.groupBLabel}（M = ${m2}, SD = ${sd2}）を比較するため${testJa}を行った結果、${higherJa}は${lowerJa}より有意に高かった（t(${dfStr}) = ${tStr}, ${pClause}, d = ${dStr}）。`
        : `${x.dvLabel}について${x.groupALabel}（M = ${m1}, SD = ${sd1}）と${x.groupBLabel}（M = ${m2}, SD = ${sd2}）を比較するため${testJa}を行った結果、両群の間に有意な差は認められなかった（t(${dfStr}) = ${tStr}, ${pClause}, d = ${dStr}）。`
      const welchEn = x.welch ? " (Welch's correction)" : ''
      const apaSentence = `An independent-samples t test${welchEn} showed ${sig ? 'a statistically significant' : 'no statistically significant'} difference in ${x.dvLabelEn} between ${x.groupALabelEn} (M = ${m1}, SD = ${sd1}) and ${x.groupBLabelEn} (M = ${m2}, SD = ${sd2}), t(${dfStr}) = ${tStr}, ${pClause}, d = ${dStr}.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'M', value: `${m1} / ${m2}`, termJa: '平均値', meaningZh: '两组各自的算术均值', tipZh: '无界统计量，APA 保留前导 0 与 2 位小数' },
          { symbol: 'SD', value: `${sd1} / ${sd2}`, termJa: '標準偏差', meaningZh: '各组数据的离散程度（标准差）', tipZh: '均值必须与 SD 成对汇报' },
          { symbol: 't(df)', value: `t(${dfStr}) = ${tStr}`, termJa: 't 値・自由度', meaningZh: '均值差相对标准误的倍数及自由度', tipZh: x.welch ? 'Welch 校正时自由度常为小数' : 'Student t 检验自由度为 n₁ + n₂ − 2' },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '有意確率 (両側)', meaningZh: '假设原假设为真时观察到当前或更极端差异的概率', tipZh: 'APA 规则：不写前导 0，小于 .001 写 p < .001' },
          { symbol: 'd', value: dStr, termJa: 'Cohen の d（効果量）', meaningZh: '以合并标准差衡量的两组均值差大小', tipZh: '参考标准：0.20 小、0.50 中、0.80 大' },
        ],
      }
    }

    case 'paired-t': {
      const x = input as PairedTInput
      const sig = x.p < (x.alpha || 0.05)
      const m1 = fmtUnbounded(x.m1),
        sd1 = fmtUnbounded(x.sd1),
        m2 = fmtUnbounded(x.m2),
        sd2 = fmtUnbounded(x.sd2)
      const tStr = fmtUnbounded(x.t),
        dfStr = fmtDf(x.df),
        pClause = fmtPClause(x.p),
        dStr = fmtUnbounded(x.d)
      const directionJa = x.m2 >= x.m1 ? '有意に上昇した' : '有意に低下した'
      const jaSentence = sig
        ? `${x.beforeLabel}（M = ${m1}, SD = ${sd1}）と${x.afterLabel}（M = ${m2}, SD = ${sd2}）の${x.dvLabel}を比較するため対応のある t 検定を行った結果、${x.afterLabel}に${directionJa}（t(${dfStr}) = ${tStr}, ${pClause}, d = ${dStr}）。`
        : `${x.beforeLabel}（M = ${m1}, SD = ${sd1}）と${x.afterLabel}（M = ${m2}, SD = ${sd2}）の${x.dvLabel}を比較するため対応のある t 検定を行った結果、有意な変化は認められなかった（t(${dfStr}) = ${tStr}, ${pClause}, d = ${dStr}）。`
      const apaSentence = `A paired-samples t test revealed ${sig ? 'a statistically significant' : 'no statistically significant'} change in ${x.dvLabelEn} from ${x.beforeLabelEn} (M = ${m1}, SD = ${sd1}) to ${x.afterLabelEn} (M = ${m2}, SD = ${sd2}), t(${dfStr}) = ${tStr}, ${pClause}, d = ${dStr}.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'M', value: `${m1} → ${m2}`, termJa: '平均値', meaningZh: '前后测或两种配对条件的均值' },
          { symbol: 'SD', value: `${sd1} / ${sd2}`, termJa: '標準偏差', meaningZh: '前后测各自的标准差' },
          { symbol: 't(df)', value: `t(${dfStr}) = ${tStr}`, termJa: 't 値・自由度', meaningZh: '差值均值与 0 比较的 t 统计量，df = 配对数 n − 1' },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '両側 p 値', meaningZh: '双侧显著性概率', tipZh: '不写前导 0，保留 3 位小数' },
          { symbol: 'd', value: dStr, termJa: 'Cohen の d', meaningZh: '配对差值的标准化效应量' },
        ],
      }
    }

    case 'oneway-anova': {
      const x = input as OnewayAnovaInput
      const sig = x.p < (x.alpha || 0.05)
      const df1 = fmtDf(x.df1),
        df2 = fmtDf(x.df2),
        fStr = fmtUnbounded(x.f),
        pClause = fmtPClause(x.p),
        eta2 = fmtBounded(x.eta2)
      const postJa = sig && x.postHocJa.trim() ? x.postHocJa.trim() : ''
      const postEn = sig && x.postHocEn.trim() ? ' ' + x.postHocEn.trim() : ''
      const jaSentence = sig
        ? `${x.ivLabel}による${x.dvLabel}の差を検討するため一元配置分散分析を行った結果、有意な主効果が認められた（F(${df1}, ${df2}) = ${fStr}, ${pClause}, η² = ${eta2}）。${postJa}`
        : `${x.ivLabel}による${x.dvLabel}の差を検討するため一元配置分散分析を行った結果、有意な主効果は認められなかった（F(${df1}, ${df2}) = ${fStr}, ${pClause}, η² = ${eta2}）。`
      const apaSentence = `A one-way ANOVA revealed ${sig ? 'a statistically significant' : 'no statistically significant'} effect of ${x.ivLabelEn} on ${x.dvLabelEn}, F(${df1}, ${df2}) = ${fStr}, ${pClause}, η² = ${eta2}.${postEn}`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'F(df₁, df₂)', value: `F(${df1}, ${df2}) = ${fStr}`, termJa: 'F 値・自由度', meaningZh: '组间均方除以组内均方的方差比；df₁ = 组数−1，df₂ = 总样本−组数' },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '有意確率', meaningZh: '各组总体均值全部相等时的极值概率' },
          { symbol: 'η²', value: eta2, termJa: 'イータ 2 乗（効果量）', meaningZh: '分组因素解释因变量总变异的比例（0~1）', tipZh: '有界统计量不写前导 0；参考标准：.01 小、.06 中、.14 大' },
        ],
      }
    }

    case 'chi-square': {
      const x = input as ChiSquareInput
      const sig = x.p < (x.alpha || 0.05)
      const dfStr = fmtDf(x.df),
        nStr = String(Math.max(0, Math.round(x.n))),
        chi2Str = fmtUnbounded(x.chi2),
        pClause = fmtPClause(x.p),
        vStr = fmtBounded(x.cramersV)
      const jaSentence = sig
        ? `${x.rowVarLabel}と${x.colVarLabel}の関連を検討するため独立性のカイ二乗検定を行った結果、有意な関連が認められた（χ²(${dfStr}, N = ${nStr}) = ${chi2Str}, ${pClause}, V = ${vStr}）。`
        : `${x.rowVarLabel}と${x.colVarLabel}の関連を検討するため独立性のカイ二乗検定を行った結果、有意な関連は認められなかった（χ²(${dfStr}, N = ${nStr}) = ${chi2Str}, ${pClause}, V = ${vStr}）。`
      const apaSentence = `A chi-square test of independence indicated ${sig ? 'a statistically significant' : 'no statistically significant'} association between ${x.rowVarLabelEn} and ${x.colVarLabelEn}, χ²(${dfStr}, N = ${nStr}) = ${chi2Str}, ${pClause}, V = ${vStr}.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'χ²', value: chi2Str, termJa: 'カイ二乗値', meaningZh: '观测频数与期望频数的总体偏离度' },
          { symbol: 'df', value: dfStr, termJa: '自由度', meaningZh: '(行数 − 1) × (列数 − 1)' },
          { symbol: 'N', value: nStr, termJa: '総サンプルサイズ', meaningZh: '列联表总观测频数', tipZh: 'APA 7th 要求卡方括号内同时写 df 与 N' },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '漸近有意確率 (両側)', meaningZh: '两分类变量相互独立时获得该卡方值的概率' },
          { symbol: 'V', value: vStr, termJa: 'クレーマーの V', meaningZh: '消除样本量影响后的关联强度（0~1）', tipZh: '有界统计量不写前导 0；小样本须同时检查期望频数是否 < 5' },
        ],
      }
    }

    case 'fisher-exact': {
      const x = input as FisherExactInput
      const sig = x.p < (x.alpha || 0.05)
      const nStr = String(Math.max(0, Math.round(x.n))),
        pClause = fmtPClause(x.p),
        orStr = fmtUnbounded(x.oddsRatio),
        phiStr = fmtBounded(x.phi)
      const jaPrefix = x.hasLowExpected
        ? `期待度数が 5 未満のセルが含まれたため、${x.rowVarLabel}と${x.colVarLabel}の関連についてフィッシャーの正確確率検定を行った結果、`
        : `${x.rowVarLabel}と${x.colVarLabel}の関連を検討するためフィッシャーの正確確率検定を行った結果、`
      const jaSentence = `${jaPrefix}${sig ? '有意な関連が認められた' : '有意な関連は認められなかった'}（N = ${nStr}, ${pClause}, OR = ${orStr}, φ = ${phiStr}）。`
      const enPrefix = x.hasLowExpected
        ? "Because expected cell counts were below 5, Fisher's exact test"
        : "Fisher's exact test"
      const apaSentence = `${enPrefix} was conducted to examine the association between ${x.rowVarLabelEn} and ${x.colVarLabelEn}, revealing ${sig ? 'a statistically significant' : 'no statistically significant'} association (N = ${nStr}, ${pClause}, OR = ${orStr}, φ = ${phiStr}).`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'N', value: nStr, termJa: '総サンプルサイズ', meaningZh: '2×2 列联表总观测数' },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '正確有意確率 (両側)', meaningZh: '基于超几何分布直接累加的精确双侧概率', tipZh: 'Fisher 精确检验不报告 χ² 统计量，直接报告精确 p' },
          { symbol: 'OR', value: orStr, termJa: 'オッズ比', meaningZh: '两行之间目标事件发生比（赔率）的倍数', tipZh: '含 0 单元格时可用 Haldane-Anscombe 加 0.5 校正' },
          { symbol: 'φ', value: phiStr, termJa: 'ファイ係数', meaningZh: '2×2 表的关联效应量（−1~+1）', tipZh: '绝对值参考标准：.10 小、.30 中、.50 大' },
        ],
      }
    }

    case 'mann-whitney': {
      const x = input as MannWhitneyInput
      const sig = x.p < (x.alpha || 0.05)
      const med1 = fmtUnbounded(x.med1),
        iqr1 = fmtUnbounded(x.iqr1),
        med2 = fmtUnbounded(x.med2),
        iqr2 = fmtUnbounded(x.iqr2)
      const uStr = fmtUnbounded(x.u),
        zStr = fmtUnbounded(x.z),
        pClause = fmtPClause(x.p),
        rStr = fmtBounded(Math.abs(x.r))
      const n1Str = String(Math.max(0, Math.round(x.n1))),
        n2Str = String(Math.max(0, Math.round(x.n2)))
      const jaSentence = sig
        ? `${x.dvLabel}について${x.groupALabel}（Mdn = ${med1}, IQR = ${iqr1}, n = ${n1Str}）と${x.groupBLabel}（Mdn = ${med2}, IQR = ${iqr2}, n = ${n2Str}）を比較するためマン・ホイットニーの U 検定を行った結果、両群の間に有意な差が認められた（U = ${uStr}, z = ${zStr}, ${pClause}, r = ${rStr}）。`
        : `${x.dvLabel}について${x.groupALabel}（Mdn = ${med1}, IQR = ${iqr1}, n = ${n1Str}）と${x.groupBLabel}（Mdn = ${med2}, IQR = ${iqr2}, n = ${n2Str}）を比較するためマン・ホイットニーの U 検定を行った結果、両群の間に有意な差は認められなかった（U = ${uStr}, z = ${zStr}, ${pClause}, r = ${rStr}）。`
      const apaSentence = `A Mann-Whitney U test indicated ${sig ? 'a statistically significant' : 'no statistically significant'} difference in ${x.dvLabelEn} between ${x.groupALabelEn} (Mdn = ${med1}, IQR = ${iqr1}, n = ${n1Str}) and ${x.groupBLabelEn} (Mdn = ${med2}, IQR = ${iqr2}, n = ${n2Str}), U = ${uStr}, z = ${zStr}, ${pClause}, r = ${rStr}.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'Mdn / IQR', value: `${med1} (${iqr1}) vs ${med2} (${iqr2})`, termJa: '中央値・四分位範囲', meaningZh: '非参数检验汇报中位数与四分位距，而非均值与 SD' },
          { symbol: 'U', value: uStr, termJa: 'Mann-Whitney の U', meaningZh: '两组秩次比较统计量（通常取 U₁ 与 U₂ 中较小者）' },
          { symbol: 'z', value: zStr, termJa: '標準化検定統計量 Z', meaningZh: 'U 统计量的正态近似标准化值（含并列秩修正）' },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '有意確率 (両側)', meaningZh: '双侧显著性概率（小样本无并列时优先用精确 p）' },
          { symbol: 'r', value: rStr, termJa: '効果量 r (= |z|/√N)', meaningZh: '非参数两组比较常用效应量（0~1）', tipZh: '参考标准：.10 小、.30 中、.50 大' },
        ],
      }
    }

    case 'correlation': {
      const x = input as CorrelationInput
      const sig = x.p < (x.alpha || 0.05)
      const df = Math.max(0, Math.round(x.n) - 2)
      const rStr = fmtBounded(x.r),
        pClause = fmtPClause(x.p)
      const absR = Math.abs(x.r)
      const strengthJa = absR >= 0.5 ? '強い' : absR >= 0.3 ? '中程度の' : '弱い'
      const dirJa = x.r >= 0 ? '正の相関' : '負の相関'
      const strengthEn = absR >= 0.5 ? 'strong' : absR >= 0.3 ? 'moderate' : 'weak'
      const dirEn = x.r >= 0 ? 'positive' : 'negative'
      const isSpearman = x.corrType === 'spearman'
      const sym = isSpearman ? 'rs' : 'r'
      const methodJa = isSpearman ? 'スピアマンの順位相関係数' : 'ピアソンの積率相関係数'
      const methodEn = isSpearman ? "Spearman's rank-order correlation" : "Pearson's correlation"
      const jaSentence = sig
        ? `${x.varXLabel}と${x.varYLabel}の関連を検討するため${methodJa}を算出した結果、有意な${strengthJa}${dirJa}が認められた（${sym}(${df}) = ${rStr}, ${pClause}）。`
        : `${x.varXLabel}と${x.varYLabel}の関連を検討するため${methodJa}を算出した結果、有意な相関は認められなかった（${sym}(${df}) = ${rStr}, ${pClause}）。`
      const apaSentence = `A ${methodEn} revealed ${sig ? `a statistically significant ${strengthEn} ${dirEn}` : 'no statistically significant'} correlation between ${x.varXLabelEn} and ${x.varYLabelEn}, ${sym}(${df}) = ${rStr}, ${pClause}.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: sym, value: rStr, termJa: isSpearman ? '順位相関係数' : '積率相関係数', meaningZh: isSpearman ? '衡量单调关联强度的秩相关系数（−1~+1）' : '衡量线性相关强度与方向（−1~+1）', tipZh: '有界统计量不写前导 0' },
          { symbol: 'df', value: String(df), termJa: '自由度 (N − 2)', meaningZh: `由样本量 N = ${Math.round(x.n)} 减去 2 得到` },
          { symbol: 'p', value: fmtPValueOnly(x.p), termJa: '有意確率 (両側)', meaningZh: '总体相关系数 ρ = 0 时观测到当前 r 的概率' },
        ],
      }
    }

    case 'regression': {
      const x = input as RegressionInput
      const sig = x.p < (x.alpha || 0.05)
      const keySig = x.keyP < (x.alpha || 0.05)
      const df1 = fmtDf(x.df1),
        df2 = fmtDf(x.df2),
        fStr = fmtUnbounded(x.f),
        pClause = fmtPClause(x.p)
      const r2Str = fmtBounded(x.r2),
        adjR2Str = fmtBounded(x.adjR2)
      const bStr = fmtUnbounded(x.keyB),
        betaStr = fmtUnbounded(x.keyBeta),
        keyPClause = fmtPClause(x.keyP)
      const jaSentence = sig
        ? `${x.dvLabel}を従属変数、${x.ivSummary}を独立変数とする重回帰分析を行った結果、回帰モデルは有意であり（F(${df1}, ${df2}) = ${fStr}, ${pClause}, R² = ${r2Str}, 調整済み R² = ${adjR2Str}）、特に「${x.keyPredictor}」が${keySig ? '有意な影響を示した' : '有意な影響を示さなかった'}（B = ${bStr}, β = ${betaStr}, ${keyPClause}）。`
        : `${x.dvLabel}を従属変数、${x.ivSummary}を独立変数とする重回帰分析を行った結果、回帰モデルは有意ではなかった（F(${df1}, ${df2}) = ${fStr}, ${pClause}, R² = ${r2Str}, 調整済み R² = ${adjR2Str}）。`
      const apaSentence = `A multiple linear regression predicting ${x.dvLabelEn} from ${x.ivSummaryEn} was ${sig ? 'statistically significant' : 'not statistically significant'}, F(${df1}, ${df2}) = ${fStr}, ${pClause}, R² = ${r2Str}, adjusted R² = ${adjR2Str}; ${x.keyPredictorEn} was ${keySig ? 'a significant' : 'not a significant'} predictor (B = ${bStr}, β = ${betaStr}, ${keyPClause}).`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: sig,
        symbols: [
          { symbol: 'F(df₁, df₂)', value: `F(${df1}, ${df2}) = ${fStr}`, termJa: 'モデル全体の F 値', meaningZh: '检验所有自变量联合起来是否优于仅用均值预测' },
          { symbol: 'R² / adj R²', value: `${r2Str} / ${adjR2Str}`, termJa: '決定係数・調整済み R²', meaningZh: '模型解释因变量变异的比例（调整后 R² 惩罚过多自变量）', tipZh: '不写前导 0；多变量模型必须同时报告調整済み R²' },
          { symbol: 'B / β', value: `B = ${bStr}, β = ${betaStr}`, termJa: '非標準化係数 B・標準化係数 β', meaningZh: 'B 为原始单位斜率，β 用于跨自变量比较相对影响力' },
          { symbol: 'p', value: `${fmtPValueOnly(x.p)} / ${fmtPValueOnly(x.keyP)}`, termJa: '有意確率', meaningZh: '分别为整体模型与单个自变量的显著性概率' },
        ],
      }
    }

    case 'cohen-kappa': {
      const x = input as CohenKappaInput
      const nStr = String(Math.max(0, Math.round(x.n)))
      const poPct = (Math.max(0, Math.min(1, cleanNum(x.po))) * 100).toFixed(1)
      const kStr = fmtBounded(x.kappa),
        loStr = fmtBounded(x.ciLow),
        hiStr = fmtBounded(x.ciHigh)
      const lk = interpretKappaLandisKoch(x.kappa)
      const jaSentence = `${x.targetLabel}（N = ${nStr}）について 2 名の評定者間の一致度をコーエンの κ 係数で算出した結果、一致率は ${poPct}% であり、κ = ${kStr}（95% CI [${loStr}, ${hiStr}]）と「${lk.ja}」が確認された。`
      const apaSentence = `Interrater reliability for ${x.targetLabelEn} (N = ${nStr}) was assessed using Cohen's kappa, yielding ${poPct}% observed agreement and κ = ${kStr}, 95% CI [${loStr}, ${hiStr}], indicating ${lk.en} agreement.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: null,
        symbols: [
          { symbol: 'N', value: nStr, termJa: '共通アノテーション数', meaningZh: '两位编码员独立重复标注的样本总量' },
          { symbol: 'Po', value: `${poPct}%`, termJa: '観測一致率', meaningZh: '未扣除偶然一致前的表面一致比例' },
          { symbol: 'κ', value: kStr, termJa: 'コーエンの κ 係数', meaningZh: '扣除随机猜测一致性后的净一致率（≤ 1）', tipZh: `Landis & Koch (1977)：${lk.ja}（${lk.zh}）` },
          { symbol: '95% CI', value: `[${loStr}, ${hiStr}]`, termJa: '95% 信頼区間', meaningZh: '总体一致率 κ 的 95% 置信区间' },
        ],
      }
    }

    case 'cronbach-alpha': {
      const x = input as CronbachAlphaInput
      const aStr = fmtBounded(x.alphaValue)
      const kStr = String(Math.max(2, Math.round(x.itemCount)))
      const nStr = String(Math.max(1, Math.round(x.n)))
      const verdictJa =
        x.alphaValue >= 0.8
          ? '高い内的整合性'
          : x.alphaValue >= 0.7
            ? '十分な内的整合性'
            : 'やや低い内的整合性（項目の見直しが必要）'
      const verdictEn =
        x.alphaValue >= 0.8 ? 'good' : x.alphaValue >= 0.7 ? 'acceptable' : 'questionable'
      const jaSentence = `${x.scaleLabel}（${kStr} 項目、N = ${nStr}）の内的整合性を検討するためクロンバックの α 係数を算出した結果、α = ${aStr} となり、${verdictJa}が確認された。`
      const apaSentence = `Internal consistency of the ${x.scaleLabelEn} (${kStr} items, N = ${nStr}) was evaluated using Cronbach's alpha, yielding α = ${aStr}, which indicates ${verdictEn} reliability.`
      return {
        method,
        jaSentence,
        apaSentence,
        significant: null,
        symbols: [
          { symbol: 'α', value: aStr, termJa: 'クロンバックの α 係数', meaningZh: '衡量同一维度各题项内部一致性的信度系数', tipZh: '有界统计量不写前导 0；社科常以 .70 为合格、.80 为良好' },
          { symbol: 'k', value: kStr, termJa: '項目数', meaningZh: '该分量表包含的题项数量' },
          { symbol: 'N', value: nStr, termJa: '有効サンプルサイズ', meaningZh: '用于信度分析的有效作答人数' },
        ],
      }
    }
  }
}
