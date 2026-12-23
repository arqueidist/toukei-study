import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { mulberry32 } from '../src/lib/stats.ts'
import { labResults } from '../src/lib/lab-results.ts'

const root = new URL('../', import.meta.url)
const random = mulberry32(20261221)
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
const score = (x, cap = 100) => Math.min(cap, Math.max(1, Math.round(x)))
const decimal = (x) => Math.round(x * 10) / 10
const sequence = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
const variable = (nameJa, meaningZh, scale = '尺度', labels) => ({
  nameJa,
  meaningZh,
  scale,
  valueLabels: labels && Object.fromEntries(labels.map((v, i) => [i + 1, v])),
})
const config = [
  [
    'employee_survey_desc',
    'descriptive',
    '员工满意度',
    '従業員満足度',
    '东京软件公司按部门汇总年度员工调查。',
    [
      variable('部署', '部门', '名義', ['営業', '企画', '開発']),
      variable('満足度', '工作满意度（百分制）'),
    ],
    (i) => [i % 10 < 5 ? 1 : i % 10 < 8 ? 2 : 3, score(73 + 12 * normal())],
    '描述统计 → 频率 → 部署、満足度 → 统计量 → 均值、中位数、众数、标准差、方差、最小值、最大值',
    '記述統計 → 度数分布表 → 部署・満足度 → 統計量 → 平均値・中央値・最頻値・標準偏差・分散・最小値・最大値',
    '探索 → 描述统计 → 将「満足度」设为连续变量并放入变量框 → 统计量 → 勾选均值、中位数、众数、标准差、方差、最小值、最大值。将「部署」设为名义变量，加入变量框并勾选频数表。',
    '探索 → 記述統計 → 連続変数「満足度」を変数欄に入れる → 統計量 → 平均値・中央値・最頻値・標準偏差・分散・最小値・最大値を選択。名義変数「部署」も変数欄に入れ、度数分布表にチェック。',
  ],
  [
    'remote_work_ttest',
    't-test',
    '办公方式与工作效率',
    '勤務形態と業務効率',
    '比较客服中心两组不同员工每天处理的咨询件数。',
    [
      variable('勤務形態', '工作方式', '名義', ['出社', '在宅']),
      variable('対応件数', '日处理件数'),
    ],
    (i) => [1 + (i % 2), score(i % 2 ? 48 + 10 * normal() : 42 + 5 * normal())],
    '比较平均值 → 独立样本 T 检验 → 检验变量「対応件数」→ 分组变量「勤務形態」→ 定义组 1、2',
    '平均の比較 → 独立したサンプルの t 検定 → 検定変数「対応件数」→ グループ化変数「勤務形態」→ グループの定義 1、2',
    'T 检验 → 独立样本 T 检验 → 因变量「対応件数」、分组变量「勤務形態」（名义，1、2）→ 检验 → 勾选 Student 和 Welch → 假设检查 → 方差齐性检验（Levene）。',
    'T検定 → 独立サンプルのT検定 → 従属変数に「対応件数」、グループ変数に「勤務形態」（名義、1・2）→ 検定 → Student と Welch を選択 → 前提条件の確認 → 等分散性の検定（Levene）。',
  ],
  [
    'training_paired_ttest',
    't-test',
    '培训效果',
    '研修の効果',
    '同一批门店员工在接待培训前后参加百分制测验。',
    [variable('研修前スコア', '培训前得分'), variable('研修後スコア', '培训后得分')],
    () => {
      const x = score(67 + 10 * normal())
      return [x, score(x + 6 + 7 * normal())]
    },
    '比较平均值 → 配对样本 T 检验 → 变量 1 研修前スコア、变量 2 研修後スコア',
    '平均の比較 → 対応のあるサンプルの t 検定 → 変数 1 研修前スコア・変数 2 研修後スコア',
    'T 检验 → 配对样本 T 检验 → 将「研修前スコア」放在左侧、「研修後スコア」放在右侧，组成一对 → 选择 Student 双侧检验，差值为前测减后测。',
    'T検定 → 対応のあるサンプルのT検定 → 左に「研修前スコア」、右に「研修後スコア」を入れてペアを作成 → Student の両側検定を選択。差は研修前から研修後を引いた値。',
  ],
  [
    'channel_purchase_chi2',
    'chi-square',
    '年龄与购买渠道',
    '年代と購入チャネル',
    '百货公司记录会员最近一笔订单使用的渠道。',
    [
      variable('年代', '年龄段', '順序', ['20代', '30代', '40代以上']),
      variable('購入チャネル', '购买渠道', '名義', ['店舗', '通販サイト', 'アプリ']),
    ],
    (i) => {
      const g = i % 3,
        u = random()
      return [g + 1, u < [0.15, 0.3, 0.57][g] ? 1 : u < [0.45, 0.75, 0.9][g] ? 2 : 3]
    },
    '描述统计 → 交叉表 → 行 年代、列 購入チャネル → 统计量 勾选卡方和 Phi 与 Cramer V → 单元格 选观测、期望、调整后标准化残差',
    '記述統計 → クロス集計表 → 行 年代・列 購入チャネル → 統計量 カイ2乗・ファイと Cramer の V → セル 観測度数・期待度数・調整済み標準化残差',
    '频数 → 独立性检验 (χ²) → 行「年代」、列「購入チャネル」，计数框留空 → 统计量 → χ²、Phi 与 Cramér’s V → 单元格 → 观测频数、期望频数。',
    '度数 → 独立性の検定 (χ²) → 行に「年代」、列に「購入チャネル」を指定し、度数欄は空欄にする → 統計量 → χ²・Phi と Cramér’s V → セル → 観測度数・期待度数。',
  ],
  [
    'store_region_anova',
    'anova',
    '地区与门店销售',
    '地域別の売上比較',
    '连锁咖啡店比较三个地区同月的单店销售额。',
    [
      variable('店舗地域', '门店地区', '名義', ['関東', '関西', '九州']),
      variable('月間売上', '月销售额（万日元）'),
    ],
    (i) => [(i % 3) + 1, decimal([570, 520, 490][i % 3] + 70 * normal())],
    '比较平均值 → 单因素 ANOVA → 因变量 月間売上、因子 店舗地域 → 选项 描述 → 事后检验 Tukey 和 Bonferroni（η² 可用组间平方和除以总平方和）',
    '平均の比較 → 一元配置分散分析 → 従属変数 月間売上・因子 店舗地域 → オプション 記述統計 → その後の検定 Tukey・Bonferroni（η² はグループ間平方和を総平方和で割る）',
    '方差分析 → 单因素方差分析 → 因变量「月間売上」、分组变量「店舗地域」（名义）→ 默认使用 Welch。要与 SPSS 经典 ANOVA 对照，勾选假定等方差（Fisher），读取 Fisher 行 → 事后检验 → Tukey。',
    '分散分析 → 一元配置分散分析 → 従属変数に「月間売上」、グループ変数に「店舗地域」（名義）→ 初期設定は Welch。SPSS の通常の分散分析と比較するには「等分散を仮定する（Fisher）」にチェックし、Fisher の行を読む → 事後検定 → Tukey。',
  ],
  [
    'ad_sales_corr',
    'correlation',
    '广告费与销售额',
    '広告費と売上の相関',
    '比较各加盟店同一月份的广告投入和营业额。',
    [variable('広告費', '广告费（万日元）'), variable('月間売上', '月销售额（万日元）')],
    () => {
      const x = decimal(8 + random() * 45)
      return [x, decimal(300 + 6 * x + 75 * normal())]
    },
    '相关 → 双变量 → 广告费「広告費」与「月間売上」→ Pearson、Spearman → 双尾',
    '相関 → 2 変量 → 広告費・月間売上 → Pearson・Spearman → 両側',
    '回归 → 相关矩阵 → 将「広告費」「月間売上」放入变量框 → 相关系数 → 勾选 Pearson 和 Spearman → 选择双侧检验并显示显著性。',
    '回帰 → 相関行列 → 変数欄に「広告費」「月間売上」を入れる → 相関係数 → Pearson と Spearman を選択 → 両側検定を指定し、有意確率を表示。',
  ],
  [
    'customer_loyalty_reg',
    'regression',
    '顾客忠诚度预测',
    '顧客忠誠度の重回帰分析',
    '用电商会员问卷中的三项百分制评价预测忠诚度。',
    [
      variable('品質評価', '品质评价'),
      variable('価格納得度', '价格认可度'),
      variable('接客評価', '服务评价'),
      variable('顧客忠誠度', '顾客忠诚度'),
    ],
    () => {
      const z = 5 * normal(),
        a = score(72 + z + 10 * normal()),
        b = score(65 + z + 12 * normal()),
        c = score(75 + z + 9 * normal())
      return [a, b, c, score(6 + 0.48 * a + 0.27 * b + 0.16 * c + 7 * normal())]
    },
    '回归 → 线性 → 因变量 顧客忠誠度 → 自变量 品質評価、価格納得度、接客評価 → 输入 → 统计量 估算、模型拟合、共线性诊断',
    '回帰 → 線型 → 従属変数 顧客忠誠度 → 独立変数 品質評価・価格納得度・接客評価 → 強制投入法 → 統計量 推定値・モデルの適合度・共線性の診断',
    '回归 → 线性回归 → 因变量「顧客忠誠度」、协变量「品質評価」「価格納得度」「接客評価」→ 模型系数 → 标准化估计值（β）→ 假设检查 → 共线性统计量（VIF）。',
    '回帰 → 線形回帰 → 従属変数に「顧客忠誠度」、共変量に「品質評価」「価格納得度」「接客評価」→ モデル係数 → 標準化推定値（β）→ 前提条件の確認 → 共線性統計量（VIF）。',
  ],
  [
    'engagement_reliability',
    'reliability',
    '敬业度量表信度',
    '従業員エンゲージメントの信頼性',
    '制造企业用六道同向题评估投入度，1 至 5 表示从非常不同意到非常同意。',
    sequence(6, (i) =>
      variable(
        '設問' + (i + 1),
        ['工作热情', '主动改善', '专注程度', '团队归属', '工作自豪感', '活动参与'][i],
        '順序',
        ['全く違う', '違う', 'どちらでもない', 'そう思う', '強くそう思う'],
      ),
    ),
    () => {
      const z = normal()
      return sequence(6, (i) => score(3.3 + (i === 5 ? 0.25 : 1) * z + 0.68 * normal(), 5))
    },
    '度量 → 可靠性分析 → 项目 設問1 至 設問6 → 模型 Alpha → 统计量 删除项目后的量表',
    '尺度 → 信頼性分析 → 項目 設問1～設問6 → モデル アルファ → 統計量 項目を削除したときの尺度',
    '因子 → 信度分析 → 加入「設問1」至「設問6」→ 量表统计量 → Cronbach’s α → 项目统计量 → 勾选删除该项后的 Cronbach’s α。',
    '因子 → 信頼性分析 → 「設問1」～「設問6」を項目欄に入れる → 尺度統計量 → クロンバックの α → 項目が削除された場合の統計量 → クロンバックの α を選択。',
  ],
  [
    'brand_factor_cluster',
    'factor',
    '品牌感知与顾客分群',
    'ブランド知覚と顧客の分類',
    '家电品牌调查顾客对创新性与可靠性的感知。各项均为 1 至 7 分，分数越高越认同。',
    sequence(8, (i) =>
      variable(
        (i < 4 ? '革新性' : '信頼性') + ((i % 4) + 1),
        [
          '设计新颖',
          '技术领先',
          '功能创新',
          '引领潮流',
          '耐用',
          '性能稳定',
          '售后可靠',
          '质量一致',
        ][i] + '（七点评分）',
      ),
    ),
    (i) => {
      const g = i % 2 ? 1 : -1,
        z = [4 + 1.35 * g + 0.96 * normal(), 4 - 1.35 * g + 0.96 * normal()]
      return sequence(8, (j) => score(z[j >> 2] + 0.65 * normal(), 7))
    },
    '降维 → 因子 → 全部八个评分 → 描述 KMO → 提取 相关矩阵、主成分、固定 2 个 → 旋转 最大方差法（Kaiser 标准化）→ 确定。分析 → 分类 → K 均值聚类 → 同八项原始分，不标准化，2 类，迭代并分类，最多 300 次，不使用运行平均值',
    '次元分解 → 因子分析 → 全8項目 → 記述統計 KMO → 抽出 相関行列・主成分法・2成分に固定 → 回転 バリマックス法（Kaiser の正規化）→ OK。分析 → 分類 → K-Means クラスタ分析 → 同じ8項目の素点・標準化なし・2群・反復と分類・最大300回・移動平均なし',
    '因子 → 主成分分析 → 加入全部 8 个评分 → 固定 2 个主成分 → 旋转选 Varimax → 假设检查 → KMO。点击右上角「模块 (+) → jamovi 库」，搜索并安装免费模块 snowCluster。分析 → snowCluster → Cluster Analysis → K-means Clustering → 使用同 8 项原始分，关闭标准化，设为 2 类。另可在同一菜单选择层次聚类。',
    '因子 → 主成分分析 → 8項目すべてを指定 → 主成分数を2に固定 → バリマックス回転 → 前提条件の確認 → KMO。右上の「モジュール (+) → jamovi ライブラリ」で無料の snowCluster を検索してインストール。分析 → snowCluster → Cluster Analysis → K-means Clustering → 同じ8項目の素点を使い、標準化をオフにして2群に設定。同じメニューから階層的クラスター分析も選択できる。',
  ],
]
for (const dir of ['datasets', 'public/datasets', 'src/data'])
  mkdirSync(new URL(dir, root), { recursive: true })
const labs = config.map(
  ([slug, lessonId, titleZh, titleJa, scenarioZh, fields, sample, zh, ja, jamoviZh, jamoviJa], i) => {
    const id = String(i + 1).padStart(2, '0'),
      csvFilename = id + '_' + slug + '.csv'
    const variables = [
      variable(
        ['従業員', '従業員', '従業員', '顧客', '店舗', '店舗', '顧客', '従業員', '顧客'][i] + 'ID',
        '记录编号（分析时排除）',
        '名義',
      ),
      ...fields,
    ]
    const lines = [
      variables.map((v) => v.nameJa),
      ...sequence([100, 96, 64, 180, 90, 80, 150, 120, 200][i], (j) => [j + 1, ...sample(j)]),
    ]
    const csv = '\uFEFF' + lines.map((r) => r.join(',')).join('\r\n') + '\r\n'
    for (const dir of ['datasets', 'public/datasets'])
      writeFileSync(new URL(dir + '/' + csvFilename, root), csv)
    const [header, ...records] = readFileSync(new URL('datasets/' + csvFilename, root), 'utf8')
      .trim()
      .split(/\r?\n/)
    const rows = records.map((line) => line.split(',').slice(1).map(Number))
    const results = labResults(i, rows, header.split(',').slice(1))
    const spssSteps = ['26', '27+'].map((version) => ({
      version,
      zh:
        (version === '26' ? '文件 → 打开 → 数据 → 选择 CSV 文件' : '文件 → 导入数据 → CSV') +
        ' → UTF-8、逗号分隔、首行变量名 → 确定。分析 → ' +
        zh +
        ' → 确定',
      ja:
        (version === '26'
          ? 'ファイル → 開く → データ → CSV ファイルを選択'
          : 'ファイル → データのインポート → CSV') +
        ' → UTF-8・コンマ区切り・先頭行を変数名として使用 → OK。分析 → ' +
        ja +
        ' → OK',
    }))
    spssSteps.push({
      version: 'jamovi',
      zh: '☰ → 打开/导入 → 选择 UTF-8 CSV，确认首行为变量名，按字典设置测量尺度。分析 → ' + jamoviZh,
      ja: '☰ → 開く/インポート → UTF-8 の CSV を選択し、先頭行の変数名と各列の測定尺度を確認。分析 → ' + jamoviJa,
    })
    const versionDiffNoteZh =
      '26 可从打开数据选择 CSV，27+ 可直接导入 CSV。部分版本两种入口都有。若未设置值标签，按字典核对数字编码。' +
      (i === 1 || i === 2
        ? '26 看「有意確率 (両側)」，27+ 若显示「片側 p」与「両側 p」，选后者。仍为单列时看双侧显著性。'
        : '26 与 27+ 的本题统计口径相同，菜单译名可能略有不同。') +
      (i === 8
        ? '成分顺序、载荷符号和簇编号可能互换。初始中心不同可能改变分群，请按中心趋势核对。'
        : '')
    return {
      id: 'lab-' + id,
      lessonId,
      stage: i === 0 ? 1 : i < 6 ? 2 : 3,
      titleZh,
      titleJa,
      scenarioZh,
      csvFilename,
      variables,
      spssSteps,
      versionDiffNoteZh,
      ...results,
    }
  },
)
writeFileSync(
  new URL('src/data/generated-spss-labs.json', root),
  JSON.stringify(
    labs,
    (_, v) => {
      if (typeof v === 'number' && !Number.isFinite(v)) throw Error('Non-finite statistic')
      return v
    },
    2,
  ) + '\n',
)
console.log('Generated ' + labs.length + ' labs and ' + labs.length * 2 + ' CSV files.')
