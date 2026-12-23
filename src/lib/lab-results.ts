import * as s from './stats.ts'
import type { LabCheck, SpssTableSpec } from '../types/toukei.ts'

export function labResults(index: number, rows: number[][], names: string[]) {
  const expectedTables: SpssTableSpec[] = [],
    checks: LabCheck[] = []
  function table(titleJa: string, headers: string, body: SpssTableSpec['rows']) {
    expectedTables.push({ titleJa, headers: headers.split('|'), rows: body })
  }
  function number(label: string, expected: number, explanationZh: string, tolerance = 0.001) {
    checks.push({
      type: 'numeric',
      stemJa: label + 'はいくつですか。',
      expected,
      tolerance,
      explanationZh,
    })
  }
  function choice(
    stemJa: string,
    optionsJa: string[],
    correctIndex: number,
    explanationZh: string,
  ) {
    checks.push({ type: 'mcq', stemJa, optionsJa, correctIndex, explanationZh })
  }
  function significant(p: number, yes: string, no: string, why: string) {
    choice(
      '有意水準を5%とすると、どの解釈が適切ですか。',
      [yes, no, '標本数だけで判断できる。'],
      p < 0.05 ? 0 : 1,
      'p ' + (p < 0.05 ? '＜' : '≥') + ' 0.05。' + why,
    )
  }
  const col = (i: number) => rows.map((r) => r[i]),
    x = col(0),
    y = col(1),
    n = rows.length
  const groups = [1, 2, 3].map((g) => rows.filter((r) => r[0] === g).map((r) => r[1]))
  const summary = (label: string, a: number[]) => {
    const d = s.descriptiveStats(a)
    return [label, d.n, d.mean, d.sd, d.se]
  }
  const greatest = (a: number[]) => a.indexOf(Math.max(...a))
  const tHeader = '区分|平均値の差|差の標準誤差|t|自由度|有意確率 (両側)'
  const tRow = (label: string, r: ReturnType<typeof s.independentTTest>['student']) => [
    label,
    r.diff,
    r.se,
    r.t,
    r.df,
    r.p,
  ]
  switch (index) {
    case 0: {
      const d = s.descriptiveStats(y)
      table('統計量', '変数|度数|平均値|中央値|最頻値|標準偏差|分散|最小値|最大値', [
        [names[1], n, d.mean, d.median, d.mode, d.sd, d.variance, d.min, d.max],
      ])
      const depts = ['営業', '企画', '開発']
      table(
        '部署別の度数分布',
        '部署|度数|パーセント',
        groups.map((g, i) => [depts[i], g.length, (g.length / n) * 100]),
      )
      number('満足度の平均値', d.mean, '将全体员工的评分相加，除以有效人数。', 0.005)
      number('満足度の標準偏差', d.sd, '样本方差的分母为 N−1，开平方得到标准差。')
      choice(
        '回答者が最も多い部署はどこですか。',
        depts,
        greatest(groups.map((g) => g.length)),
        '比较度数列，每名员工只计一次。',
      )
      break
    }
    case 1: {
      const r = s.independentTTest(groups[0], groups[1]),
        l = r.levene
      table('グループ統計量', '勤務形態|度数|平均値|標準偏差|平均値の標準誤差', [
        summary('出社', groups[0]),
        summary('在宅', groups[1]),
      ])
      table('等分散性のための Levene の検定', 'F 値|有意確率', [[l.f, l.p]])
      table('独立サンプルの検定', tHeader, [
        tRow('等分散を仮定する', r.student),
        tRow('等分散を仮定しない', r.welch),
      ])
      number(
        '等分散を仮定した場合の t 値',
        r.student.t,
        '第一行使用合并方差，差值方向为出社减在宅。',
      )
      number(
        '等分散を仮定しない場合の両側 p 値',
        r.welch.p,
        'Welch 行的双侧概率用于判断两组均值差异。',
        0.00051,
      )
      number('等分散を仮定しない場合の自由度', r.welch.df, '第二行采用 Welch 自由度，保留小数。')
      choice(
        'Levene の検定を5%水準で行った結果はどれですか。',
        ['等分散性を棄却する。', '等分散性を棄却できない。', '平均値が等しいと証明された。'],
        l.p < 0.05 ? 0 : 1,
        'Levene 检验比较方差。p 小于 0.05 时优先读 Welch 行。',
      )
      break
    }
    case 2: {
      const r = s.pairedTTest(x, y)
      table('対応サンプルの統計量', '時点|度数|平均値|標準偏差|平均値の標準誤差', [
        summary(names[0], x),
        summary(names[1], y),
      ])
      table('対応サンプルの検定', tHeader, [tRow('研修前 − 研修後', r)])
      number('対応のある t 値', r.t, '同一员工前测减后测，用差值的标准误作分母。')
      choice(
        '研修後の平均点はどう変化しましたか。',
        ['低下した。', '変わらなかった。', '上昇した。'],
        1 - Math.sign(r.diff),
        '前测减后测为负，表示后测平均分较高。',
      )
      break
    }
    case 3: {
      const m = groups.map((g) => [1, 2, 3].map((j) => g.filter((v) => v === j).length)),
        r = s.chiSquareIndependence(m)
      const ages = ['20代', '30代', '40代以上'],
        head = '年代|店舗|通販サイト|アプリ'
      table('年代と購入チャネルのクロス表', head + '|合計', [
        ...m.map((a, i) => [ages[i], ...a, r.rows[i]]),
        ['合計', ...r.cols, n],
      ])
      for (const [i, a] of [r.expected, r.adjustedResiduals].entries())
        table(
          i ? '調整済み残差' : '期待度数',
          head,
          a.map((v, j) => [ages[j], ...v]),
        )
      table('カイ2乗検定', '値|自由度|漸近有意確率 (両側)', [[r.chi2, r.df, r.p]])
      table('対称性による類似度', '指標|値', [['Cramer の V', r.v]])
      number(
        'Pearson のカイ2乗値',
        r.chi2,
        '把九格的观测与期望之差的平方分别除以期望度数，再求和。',
      )
      number('Cramer の V', r.v, '用样本量和较小的维度自由度校正卡方值，再开平方。')
      significant(
        r.p,
        '年代と購入チャネルには関連がある。',
        '年代と購入チャネルの関連は確認できない。',
        '独立性检验不说明因果方向。',
      )
      break
    }
    case 4: {
      const r = s.oneWayAnova(groups),
        regions = ['関東', '関西', '九州']
      table(
        '記述統計量',
        '地域|度数|平均値|標準偏差|標準誤差',
        groups.map((g, i) => summary(regions[i], g)),
      )
      table('分散分析', '変動因|平方和|自由度|平均平方|F 値|有意確率', [
        ['グループ間', r.between, r.df1, r.msBetween, r.f, r.p],
        ['グループ内', r.within, r.df2, r.msWithin, '', ''],
        ['合計', r.between + r.within, n - 1, '', '', ''],
      ])
      table('効果量', '指標|値', [['イータの2乗', r.etaSquared]])
      table(
        '多重比較',
        '地域 I|地域 J|平均値の差 (I−J)|標準誤差|Tukey HSD 有意確率|Bonferroni 有意確率',
        r.pairwise.map((p) => [regions[p.i], regions[p.j], p.diff, p.se, p.tukeyP, p.bonferroniP]),
      )
      number('分散分析の F 値', r.f, '组间均方除以组内均方。')
      significant(
        r.p,
        '少なくとも一組の地域で平均売上が異なる。',
        '地域間の平均売上の差は確認できない。',
        '总体 F 检验后，查看多重比较确认哪些地区有差异。',
      )
      break
    }
    case 5: {
      const a = s.pearsonCorr(x, y),
        b = s.spearmanCorr(x, y)
      table(
        '広告費と月間売上の相関',
        '指標|相関係数|有意確率 (両側)|度数',
        [a, b].map((v, i) => [
          i ? 'Spearman のロー' : 'Pearson の相関係数',
          v,
          Math.abs(v) === 1 ? 0 : s.tTwoTailedP(v * Math.sqrt((n - 2) / (1 - v * v)), n - 2),
          n,
        ]),
      )
      number('Pearson の相関係数', a, '读取广告费与销售额的交叉单元格。')
      number('Spearman の順位相関係数', b, '并列值按平均秩处理。')
      choice(
        '直線的な関係の方向はどれですか。',
        ['負の相関', '無相関', '正の相関'],
        1 + Math.sign(a),
        '看 Pearson 系数的正负，相关本身不能证明广告带来销售增长。',
      )
      break
    }
    case 6: {
      const r = s.multipleRegression(
        rows.map((v) => v.slice(0, 3)),
        col(3),
        names.slice(0, 3),
      )
      table('モデルの要約', 'R|R 2 乗|調整済み R 2 乗|推定値の標準誤差', [
        [Math.sqrt(r.r2), r.r2, r.adjR2, Math.sqrt(r.mse)],
      ])
      const total = s.descriptiveStats(col(3)).variance * (n - 1)
      table('分散分析', '変動因|平方和|自由度|平均平方|F 値|有意確率', [
        ['回帰', total - r.sse, 3, (total - r.sse) / 3, r.f, r.p],
        ['残差', r.sse, r.df, r.mse, '', ''],
        ['合計', total, n - 1, '', '', ''],
      ])
      table(
        '係数',
        '変数|B|標準誤差|ベータ|t|有意確率|VIF',
        r.coefficients.map((v, i) => [
          v.name,
          v.b,
          v.se,
          i ? v.beta : '',
          v.t,
          v.p,
          i ? v.vif : '',
        ]),
      )
      number('決定係数', r.r2, 'R² 表示模型解释的忠诚度变异比例。')
      choice(
        '標準化係数の絶対値が最大の説明変数はどれですか。',
        names.slice(0, 3),
        greatest(r.coefficients.slice(1).map((v) => Math.abs(v.beta))),
        '排除常量行，比较标准化系数的绝对值。',
      )
      break
    }
    case 7: {
      const r = s.cronbachAlpha(rows)
      table('信頼性統計量', 'Cronbach のアルファ|項目の数', [[r.alpha, names.length]])
      table(
        '項目合計統計量',
        '項目|項目が削除された場合の Cronbach のアルファ',
        names.map((v, i) => [v, r.alphaIfDeleted[i]]),
      )
      number('全項目の Cronbach のアルファ', r.alpha, '采用原始项目方差计算，不使用标准化项目列。')
      choice(
        '削除後のアルファが最大になる項目はどれですか。',
        names,
        greatest(r.alphaIfDeleted),
        '逐行比较删除后的 α，再核对题意和编码，避免只按数值删题。',
      )
      break
    }
    case 8: {
      const f = s.kmoAndFactorAnalysis(rows, 2),
        k = s.kMeansCluster(rows, 2)
      table('標本妥当性', '指標|値', [['KMO', f.kmo]])
      table(
        '説明された分散の合計',
        '成分|初期の固有値|分散の %|累積 %',
        f.eigenvalues.map((v, i, a) => [
          i + 1,
          v,
          (v * 100) / a.length,
          (a.slice(0, i + 1).reduce((x, y) => x + y) * 100) / a.length,
        ]),
      )
      table(
        '回転後の成分行列',
        '変数|成分 1|成分 2',
        names.map((v, i) => [v, ...f.loadings[i]]),
      )
      table(
        '最終クラスタ中心',
        '変数|クラスタ 1|クラスタ 2',
        names.map((v, i) => [v, ...k.centroids.map((c) => c[i])]),
      )
      table(
        '各クラスタのケース数',
        'クラスタ|度数',
        k.counts.map((v, i) => [i + 1, v]),
      )
      number('KMO の値', f.kmo, 'KMO 比较相关与偏相关的平方和，旋转不改变它。')
      number(
        '第2成分までの累積寄与率（%）',
        100 * f.cumulativeVariance,
        '前两个特征值之和除以八，再乘 100。',
        0.01,
      )
      const high = k.centroids[0][0] > k.centroids[1][0] ? 0 : 1
      choice(
        '革新性1の中心が高い群では、もう一方の群に比べて信頼性1の中心はどうですか。',
        ['高い。', '等しい。', '低い。'],
        1 - Math.sign(k.centroids[high][4] - k.centroids[1 - high][4]),
        '先用革新性1定位群组，再横向比较信頼性1，聚类编号可能互换。',
      )
      break
    }
    default:
      throw Error('Unknown lab')
  }
  return { expectedTables, checks }
}
