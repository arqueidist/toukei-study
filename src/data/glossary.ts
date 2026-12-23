import type { GlossaryEntry } from '../types/toukei'

export const GLOSSARY: GlossaryEntry[] = [
  {
    id: 'scales-1', stage: 1, category: '量尺', core: true,
    termJa: '測定尺度', reading: 'そくていしゃくど', termZh: '测量尺度',
    explanationZh: '决定数据可以进行哪些比较和运算。', spssLabel: '変数ビュー → 尺度',
  },
  {
    id: 'scales-2', stage: 1, category: '量尺', core: true,
    termJa: '名義尺度', reading: 'めいぎしゃくど', termZh: '名义尺度',
    explanationZh: '只区分类别，例如门店名称。', spssLabel: '変数ビュー → 名義',
  },
  {
    id: 'scales-3', stage: 1, category: '量尺', core: true,
    termJa: '順序尺度', reading: 'じゅんじょしゃくど', termZh: '顺序尺度',
    explanationZh: '能排高低，但每档距离未必相等。', spssLabel: '変数ビュー → 順序',
  },
  {
    id: 'scales-4', stage: 1, category: '量尺', core: true,
    termJa: '間隔尺度', reading: 'かんかくしゃくど', termZh: '间隔尺度',
    explanationZh: '相邻单位等距，零点可由人约定。', spssLabel: '変数ビュー → スケール',
  },
  {
    id: 'scales-5', stage: 1, category: '量尺', core: true,
    termJa: '比例尺度', reading: 'ひれいしゃくど', termZh: '比例尺度',
    explanationZh: '有真实零点，可比较倍数。', spssLabel: '変数ビュー → スケール',
  },
  {
    id: 'scales-6', stage: 1, category: '量尺', core: false,
    termJa: '変数', reading: 'へんすう', termZh: '变量',
    explanationZh: '数据中记录同一种属性的一列。', spssLabel: '変数ビュー → 名前',
  },
  {
    id: 'scales-7', stage: 1, category: '量尺', core: false,
    termJa: '値ラベル', reading: 'あたいらべる', termZh: '值标签',
    explanationZh: '说明数字编码代表的类别。', spssLabel: '変数ビュー → 値',
  },
  {
    id: 'scales-8', stage: 1, category: '量尺', core: false,
    termJa: '欠損値', reading: 'けっそんち', termZh: '缺失值',
    explanationZh: '未取得或被指定为无效的观测值。', spssLabel: '変数ビュー → 欠損値',
  },
  {
    id: 'descriptive-1', stage: 1, category: '描述统计', core: true,
    termJa: '平均値', reading: 'へいきんち', termZh: '平均数', abbr: 'M',
    explanationZh: '所有有效值之和除以有效个数。', spssLabel: '分析→記述統計→度数分布表 → 平均値',
  },
  {
    id: 'descriptive-2', stage: 1, category: '描述统计', core: true,
    termJa: '中央値', reading: 'ちゅうおうち', termZh: '中位数', abbr: 'Md',
    explanationZh: '排序后居中的数，偶数个时取中间两数的平均。', spssLabel: '分析→記述統計→度数分布表 → 中央値',
  },
  {
    id: 'descriptive-3', stage: 1, category: '描述统计', core: true,
    termJa: '最頻値', reading: 'さいひんち', termZh: '众数',
    explanationZh: '出现次数最多的取值。', spssLabel: '分析→記述統計→度数分布表 → 最頻値',
  },
  {
    id: 'descriptive-4', stage: 1, category: '描述统计', core: true,
    termJa: '分散', reading: 'ぶんさん', termZh: '方差',
    explanationZh: '样本中离均差平方和除以样本量减一。', spssLabel: '分析→記述統計→度数分布表 → 分散',
  },
  {
    id: 'descriptive-5', stage: 1, category: '描述统计', core: true,
    termJa: '標準偏差', reading: 'ひょうじゅんへんさ', termZh: '标准差', abbr: 'SD',
    explanationZh: '方差开平方后得到的典型波动尺度。', spssLabel: '分析→記述統計→度数分布表 → 標準偏差',
  },
  {
    id: 'descriptive-6', stage: 1, category: '描述统计', core: false,
    termJa: '四分位数', reading: 'しぶんいすう', termZh: '四分位数',
    explanationZh: '将有序数据按四等份划分的分界值。', spssLabel: '分析→記述統計→度数分布表 → 四分位数',
  },
  {
    id: 'descriptive-7', stage: 1, category: '描述统计', core: false,
    termJa: '四分位範囲', reading: 'しぶんいはんい', termZh: '四分位距', abbr: 'IQR',
    explanationZh: '第三四分位数减去第一四分位数。', spssLabel: '分析→記述統計→探索的→四分位範囲',
  },
  {
    id: 'descriptive-8', stage: 1, category: '描述统计', core: false,
    termJa: '範囲', reading: 'はんい', termZh: '极差',
    explanationZh: '最大值减去最小值。', spssLabel: '分析→記述統計→度数分布表 → 範囲',
  },
  {
    id: 'crosstab-1', stage: 1, category: '图表', core: true,
    termJa: '度数', reading: 'どすう', termZh: '频数',
    explanationZh: '某个类别中的观察次数。', spssLabel: '分析→記述統計 → 度数分布表→度数',
  },
  {
    id: 'crosstab-2', stage: 1, category: '图表', core: true,
    termJa: '有効パーセント', reading: 'ゆうこうぱーせんと', termZh: '有效百分比',
    explanationZh: '排除缺失数据后重新计算的比例。', spssLabel: '分析→記述統計 → 度数分布表→有効パーセント',
  },
  {
    id: 'crosstab-3', stage: 1, category: '图表', core: true,
    termJa: '累積パーセント', reading: 'るいせきぱーせんと', termZh: '累计百分比',
    explanationZh: '按顺序累加到当前类别的有效百分比。', spssLabel: '分析→記述統計 → 度数分布表→累積パーセント',
  },
  {
    id: 'crosstab-4', stage: 1, category: '图表', core: true,
    termJa: 'クロス集計表', reading: 'くろすしゅうけいひょう', termZh: '交叉表',
    explanationZh: '用行和列展示两类属性的组合频数。', spssLabel: '分析→記述統計 → クロス集計表',
  },
  {
    id: 'crosstab-5', stage: 1, category: '图表', core: true,
    termJa: '行パーセント', reading: 'ぎょうぱーせんと', termZh: '行百分比',
    explanationZh: '用该行合计作分母计算的占比。', spssLabel: '分析→記述統計 → クロス集計表→セル→行',
  },
  {
    id: 'crosstab-6', stage: 1, category: '图表', core: false,
    termJa: 'ヒストグラム', reading: 'ひすとぐらむ', termZh: '直方图',
    explanationZh: '用相邻区间展示数值分布。', spssLabel: 'グラフ→グラフビルダー→ヒストグラム',
  },
  {
    id: 'crosstab-7', stage: 1, category: '图表', core: false,
    termJa: '箱ひげ図', reading: 'はこひげず', termZh: '箱线图',
    explanationZh: '用箱体呈现中间一半数据的范围。', spssLabel: 'グラフ→グラフビルダー→箱ひげ図',
  },
  {
    id: 'crosstab-8', stage: 1, category: '图表', core: false,
    termJa: '散布図', reading: 'さんぷず', termZh: '散点图',
    explanationZh: '用点的位置表达两个数值的关系。', spssLabel: 'グラフ→グラフビルダー→散布図',
  },
  {
    id: 'hypothesis-1', stage: 2, category: '假设检验', core: true,
    termJa: '帰無仮説', reading: 'きむかせつ', termZh: '原假设', abbr: 'H₀',
    explanationZh: '检验中暂时假定成立的说法，例如两组总体均值相等。', spssLabel: '独立サンプルの検定 → 有意確率',
  },
  {
    id: 'hypothesis-2', stage: 2, category: '假设检验', core: true,
    termJa: '対立仮説', reading: 'たいりつかせつ', termZh: '备择假设', abbr: 'H₁',
    explanationZh: '与原假设对立的研究主张。', spssLabel: '独立サンプルの検定 → 有意確率 (両側)',
  },
  {
    id: 'hypothesis-3', stage: 2, category: '假设检验', core: true,
    termJa: '有意水準', reading: 'ゆういすいじゅん', termZh: '显著性水平', abbr: 'α',
    explanationZh: '研究前设定的误拒风险上限。', spssLabel: '独立サンプルの検定 → 有意確率',
  },
  {
    id: 'hypothesis-4', stage: 2, category: '假设检验', core: true,
    termJa: '有意確率', reading: 'ゆういかくりつ', termZh: 'p值', abbr: 'p',
    explanationZh: '原假设及模型成立时得到当前或更极端结果的概率。', spssLabel: '独立サンプルの検定 → 有意確率 (両側)／両側 p',
  },
  {
    id: 'hypothesis-5', stage: 2, category: '假设检验', core: true,
    termJa: '第1種の過誤', reading: 'だいいっしゅのかご', termZh: '第一类错误',
    explanationZh: '原假设为真时却拒绝了它。', spssLabel: '独立サンプルの検定 → 有意確率',
  },
  {
    id: 'hypothesis-6', stage: 2, category: '假设检验', core: false,
    termJa: '第2種の過誤', reading: 'だいにしゅのかご', termZh: '第二类错误', abbr: 'β',
    explanationZh: '原假设为假时未拒绝它。', spssLabel: '分析→検定力分析（27+）',
  },
  {
    id: 'hypothesis-7', stage: 2, category: '假设检验', core: false,
    termJa: '信頼区間', reading: 'しんらいくかん', termZh: '置信区间', abbr: 'CI',
    explanationZh: '重复抽样时按同样方法构造的区间有指定比例覆盖真值。', spssLabel: '独立サンプルの検定 → 差の95%信頼区間',
  },
  {
    id: 'hypothesis-8', stage: 2, category: '假设检验', core: false,
    termJa: '両側検定', reading: 'りょうがわけんてい', termZh: '双侧检验',
    explanationZh: '两个方向的偏离都计入证据。', spssLabel: '独立サンプルの検定 → 有意確率 (両側)／両側 p',
  },
  {
    id: 't-test-1', stage: 2, category: '均值比较', core: true,
    termJa: '独立サンプルのt検定', reading: 'どくりつさんぷるのてぃーけんてい', termZh: '独立样本t检验',
    explanationZh: '比较两组独立观测的总体均值。', spssLabel: '分析→平均の比較 → 独立したサンプルの t 検定',
  },
  {
    id: 't-test-2', stage: 2, category: '均值比较', core: true,
    termJa: '対応のあるt検定', reading: 'たいおうのあるてぃーけんてい', termZh: '配对t检验',
    explanationZh: '检验配对差值的总体均值是否为零。', spssLabel: '分析→平均の比較 → 対応のあるサンプルの t 検定',
  },
  {
    id: 't-test-3', stage: 2, category: '均值比较', core: true,
    termJa: '標準誤差', reading: 'ひょうじゅんごさ', termZh: '标准误', abbr: 'SE',
    explanationZh: '描述估计量随抽样变化的程度。', spssLabel: '分析→平均の比較 → グループ統計量→平均値の標準誤差',
  },
  {
    id: 't-test-4', stage: 2, category: '均值比较', core: true,
    termJa: '自由度', reading: 'じゆうど', termZh: '自由度', abbr: 'df',
    explanationZh: '计算统计量时能独立变化的信息数。', spssLabel: '分析→平均の比較 → 独立サンプルの検定→自由度',
  },
  {
    id: 't-test-5', stage: 2, category: '均值比较', core: true,
    termJa: '等分散性', reading: 'とうぶんさんせい', termZh: '方差齐性',
    explanationZh: '各组总体的方差相等。', spssLabel: '分析→平均の比較 → 等分散を仮定する',
  },
  {
    id: 't-test-6', stage: 2, category: '均值比较', core: false,
    termJa: 'Leveneの検定', reading: 'るびーんのけんてい', termZh: '莱文检验',
    explanationZh: '检查各组方差是否相同。', spssLabel: '分析→平均の比較 → 等分散性のための Levene の検定',
  },
  {
    id: 't-test-7', stage: 2, category: '均值比较', core: false,
    termJa: 'Welchのt検定', reading: 'うぇるちのてぃーけんてい', termZh: '韦尔奇t检验',
    explanationZh: '不要求两总体方差相等的独立样本检验。', spssLabel: '分析→平均の比較 → 等分散を仮定しない',
  },
  {
    id: 't-test-8', stage: 2, category: '均值比较', core: false,
    termJa: 't値', reading: 'てぃーち', termZh: 't统计量', abbr: 't',
    explanationZh: '估计值与假设值之差除以标准误。', spssLabel: '分析→平均の比較 → 独立サンプルの検定→t',
  },
  {
    id: 'chi-square-1', stage: 2, category: '分类关联', core: true,
    termJa: 'カイ二乗検定', reading: 'かいにじょうけんてい', termZh: '卡方检验', abbr: 'χ²',
    explanationZh: '汇总观察频数相对期望频数的偏离。', spssLabel: '分析→記述統計→クロス集計表 → 統計量→カイ2乗',
  },
  {
    id: 'chi-square-2', stage: 2, category: '分类关联', core: true,
    termJa: '独立性の検定', reading: 'どくりつせいのけんてい', termZh: '独立性检验',
    explanationZh: '判断两个分类属性之间是否有关联。', spssLabel: '分析→記述統計→クロス集計表 → Pearson のカイ2乗',
  },
  {
    id: 'chi-square-3', stage: 2, category: '分类关联', core: true,
    termJa: '観測度数', reading: 'かんそくどすう', termZh: '观察频数',
    explanationZh: '在样本中实际数到的个数。', spssLabel: '分析→記述統計→クロス集計表 → セル→観測値',
  },
  {
    id: 'chi-square-4', stage: 2, category: '分类关联', core: true,
    termJa: '期待度数', reading: 'きたいどすう', termZh: '期望频数',
    explanationZh: '独立时用行合计乘列合计再除以总数。', spssLabel: '分析→記述統計→クロス集計表 → セル→期待値',
  },
  {
    id: 'chi-square-5', stage: 2, category: '分类关联', core: true,
    termJa: '調整済み残差', reading: 'ちょうせいずみざんさ', termZh: '调整后残差',
    explanationZh: '考虑行列边际比例后衡量单格偏离。', spssLabel: '分析→記述統計→クロス集計表 → セル→調整済み標準化',
  },
  {
    id: 'chi-square-6', stage: 2, category: '分类关联', core: false,
    termJa: '漸近有意確率', reading: 'ぜんきんゆういかくりつ', termZh: '渐近显著性',
    explanationZh: '用大样本近似分布计算的p值。', spssLabel: '分析→記述統計→クロス集計表 → 漸近有意確率 (両側)',
  },
  {
    id: 'chi-square-7', stage: 2, category: '分类关联', core: false,
    termJa: 'Fisherの正確確率検定', reading: 'ふぃっしゃーのせいかくかくりつけんてい', termZh: '费舍尔精确检验',
    explanationZh: '小样本列联表中常用的精确检验。', spssLabel: '分析→記述統計→クロス集計表 → Fisher の直接法',
  },
  {
    id: 'chi-square-8', stage: 2, category: '分类关联', core: false,
    termJa: 'CramérのV', reading: 'くらめーるのぶい', termZh: '克拉默V', abbr: 'V',
    explanationZh: '用零到一表示分类变量关联强度。', spssLabel: '分析→記述統計→クロス集計表 → 統計量→ファイと Cramer の V',
  },
  {
    id: 'anova-1', stage: 2, category: '方差分析', core: true,
    termJa: '一元配置分散分析', reading: 'いちげんはいちぶんさんぶんせき', termZh: '单因素方差分析', abbr: 'ANOVA',
    explanationZh: '检验一个分组因素下各总体均值是否相等。', spssLabel: '分析→平均の比較→一元配置分散分析 → 分散分析',
  },
  {
    id: 'anova-2', stage: 2, category: '方差分析', core: true,
    termJa: '要因', reading: 'よういん', termZh: '因素',
    explanationZh: '划分实验条件的属性，如包装类型。', spssLabel: '分析→平均の比較→一元配置分散分析 → 因子',
  },
  {
    id: 'anova-3', stage: 2, category: '方差分析', core: true,
    termJa: '平方和', reading: 'へいほうわ', termZh: '平方和', abbr: 'SS',
    explanationZh: '将各项偏离平方再累加得到的波动总量。', spssLabel: '分析→平均の比較→一元配置分散分析 → 平方和',
  },
  {
    id: 'anova-4', stage: 2, category: '方差分析', core: true,
    termJa: '平均平方', reading: 'へいきんへいほう', termZh: '均方', abbr: 'MS',
    explanationZh: '平方和除以相应自由度。', spssLabel: '分析→平均の比較→一元配置分散分析 → 平均平方',
  },
  {
    id: 'anova-5', stage: 2, category: '方差分析', core: true,
    termJa: 'F値', reading: 'えふち', termZh: 'F统计量', abbr: 'F',
    explanationZh: '经典单因素检验中组间均方与组内均方之比。', spssLabel: '分析→平均の比較→一元配置分散分析 → F 値',
  },
  {
    id: 'anova-6', stage: 2, category: '方差分析', core: false,
    termJa: '多重比較', reading: 'たじゅうひかく', termZh: '多重比较',
    explanationZh: '同时比较多个组对时控制误报风险。', spssLabel: '分析→平均の比較→一元配置分散分析 → その後の検定',
  },
  {
    id: 'anova-7', stage: 2, category: '方差分析', core: false,
    termJa: 'Tukey法', reading: 'てゅーきーほう', termZh: '图基法', abbr: 'HSD',
    explanationZh: '方差齐时比较所有均值组对的常用方法。', spssLabel: '分析→平均の比較→一元配置分散分析 → その後の検定→Tukey',
  },
  {
    id: 'anova-8', stage: 2, category: '方差分析', core: false,
    termJa: '効果量', reading: 'こうかりょう', termZh: '效应量',
    explanationZh: '描述差异或关系的实际大小。', spssLabel: '分析→平均の比較→一元配置分散分析 → 分散分析→平方和',
  },
  {
    id: 'correlation-1', stage: 2, category: '相关', core: true,
    termJa: '相関係数', reading: 'そうかんけいすう', termZh: '相关系数',
    explanationZh: '用符号和绝对值描述关联方向与强弱。', spssLabel: '分析→相関→2変量 → 相関係数',
  },
  {
    id: 'correlation-2', stage: 2, category: '相关', core: true,
    termJa: 'Pearsonの積率相関係数', reading: 'ぴあそんのせきりつそうかんけいすう', termZh: '皮尔逊相关系数', abbr: 'r',
    explanationZh: '衡量两个数值变量的直线关系。', spssLabel: '分析→相関→2変量 → Pearson の相関係数',
  },
  {
    id: 'correlation-3', stage: 2, category: '相关', core: true,
    termJa: 'Spearmanの順位相関係数', reading: 'すぴあまんのじゅんいそうかんけいすう', termZh: '斯皮尔曼秩相关', abbr: 'ρ',
    explanationZh: '用名次衡量单调关系。', spssLabel: '分析→相関→2変量 → Spearman のロー',
  },
  {
    id: 'correlation-4', stage: 2, category: '相关', core: true,
    termJa: '正の相関', reading: 'せいのそうかん', termZh: '正相关',
    explanationZh: '一个指标较高时另一个也倾向较高。', spssLabel: '分析→相関→2変量 → 相関係数（正）',
  },
  {
    id: 'correlation-5', stage: 2, category: '相关', core: true,
    termJa: '負の相関', reading: 'ふのそうかん', termZh: '负相关',
    explanationZh: '一个指标较高时另一个倾向较低。', spssLabel: '分析→相関→2変量 → 相関係数（負）',
  },
  {
    id: 'correlation-6', stage: 2, category: '相关', core: false,
    termJa: '疑似相関', reading: 'ぎじそうかん', termZh: '伪相关',
    explanationZh: '表面关系可能来自共同的第三因素。', spssLabel: '分析→相関→偏相関',
  },
  {
    id: 'correlation-7', stage: 2, category: '相关', core: false,
    termJa: '外れ値', reading: 'はずれち', termZh: '离群值',
    explanationZh: '明显偏离大多数观测的点。', spssLabel: 'グラフ→グラフビルダー→箱ひげ図',
  },
  {
    id: 'correlation-8', stage: 2, category: '相关', core: false,
    termJa: '偏相関係数', reading: 'へんそうかんけいすう', termZh: '偏相关系数',
    explanationZh: '扣除控制变量的线性影响后计算的相关。', spssLabel: '分析→相関→偏相関',
  },
  {
    id: 'regression-1', stage: 3, category: '回归', core: true,
    termJa: '単回帰分析', reading: 'たんかいきぶんせき', termZh: '简单回归',
    explanationZh: '用一个预测变量拟合结果。', spssLabel: '分析→回帰→線型 → 独立変数（1項目）',
  },
  {
    id: 'regression-2', stage: 3, category: '回归', core: true,
    termJa: '重回帰分析', reading: 'じゅうかいきぶんせき', termZh: '多元回归',
    explanationZh: '同时用多个预测变量解释一个结果。', spssLabel: '分析→回帰→線型 → 独立変数（複数項目）',
  },
  {
    id: 'regression-3', stage: 3, category: '回归', core: true,
    termJa: '決定係数', reading: 'けっていけいすう', termZh: '决定系数', abbr: 'R²',
    explanationZh: '含截距模型解释的样本总变异比例。', spssLabel: '分析→回帰→線型 → モデルの要約→R 2 乗',
  },
  {
    id: 'regression-4', stage: 3, category: '回归', core: true,
    termJa: '自由度調整済み決定係数', reading: 'じゆうどちょうせいずみけっていけいすう', termZh: '调整后决定系数',
    explanationZh: '考虑预测变量数量和样本量后调整的拟合指标。', spssLabel: '分析→回帰→線型 → モデルの要約→調整済み R 2 乗',
  },
  {
    id: 'regression-5', stage: 3, category: '回归', core: true,
    termJa: '非標準化係数', reading: 'ひひょうじゅんかけいすう', termZh: '非标准化系数', abbr: 'B',
    explanationZh: '其他条件相同时自变量每增加一单位对应的预测变化。', spssLabel: '分析→回帰→線型 → 係数→非標準化係数→B',
  },
  {
    id: 'regression-6', stage: 3, category: '回归', core: false,
    termJa: '標準化偏回帰係数', reading: 'ひょうじゅんかへんかいきけいすう', termZh: '标准化偏回归系数', abbr: 'β',
    explanationZh: '其他项固定时以标准差单位表达的斜率。', spssLabel: '分析→回帰→線型 → 係数→標準化係数→ベータ',
  },
  {
    id: 'regression-7', stage: 3, category: '回归', core: false,
    termJa: '多重共線性', reading: 'たじゅうきょうせんせい', termZh: '多重共线性',
    explanationZh: '预测变量之间线性重叠过多会造成系数不稳定。', spssLabel: '分析→回帰→線型 → 統計量→共線性の診断',
  },
  {
    id: 'regression-8', stage: 3, category: '回归', core: false,
    termJa: '分散拡大係数', reading: 'ぶんさんかくだいけいすう', termZh: '方差膨胀因子', abbr: 'VIF',
    explanationZh: '衡量共线性让系数估计方差放大的倍数。', spssLabel: '分析→回帰→線型 → 係数→共線性の統計量→VIF',
  },
  {
    id: 'regression-9', stage: 3, category: '回归', core: false,
    termJa: '残差', reading: 'ざんさ', termZh: '残差',
    explanationZh: '实际值减去模型预测值。', spssLabel: '分析→回帰→線型 → 保存→残差',
  },
  {
    id: 'regression-10', stage: 3, category: '回归', core: false,
    termJa: '定数項', reading: 'ていすうこう', termZh: '截距',
    explanationZh: '所有预测变量为零时的预测值。', spssLabel: '分析→回帰→線型 → 係数→（定数）',
  },
  {
    id: 'reliability-1', stage: 3, category: '信度', core: true,
    termJa: '信頼性', reading: 'しんらいせい', termZh: '信度',
    explanationZh: '衡量测量结果的一致程度。', spssLabel: '分析→尺度→信頼性分析 → 信頼性統計量',
  },
  {
    id: 'reliability-2', stage: 3, category: '信度', core: true,
    termJa: '内的一貫性', reading: 'ないてきいっかんせい', termZh: '内部一致性',
    explanationZh: '同一量表中各题测量结果的协调程度。', spssLabel: '分析→尺度→信頼性分析 → モデル→アルファ',
  },
  {
    id: 'reliability-3', stage: 3, category: '信度', core: true,
    termJa: 'Cronbachのα係数', reading: 'くろんばっくのあるふぁけいすう', termZh: '克隆巴赫α', abbr: 'α',
    explanationZh: '综合题数与题间协变衡量一致性。', spssLabel: '分析→尺度→信頼性分析 → 信頼性統計量→Cronbach のアルファ',
  },
  {
    id: 'reliability-4', stage: 3, category: '信度', core: true,
    termJa: '逆転項目', reading: 'ぎゃくてんこうもく', termZh: '反向题',
    explanationZh: '得分方向与量表目标相反的题。', spssLabel: '変換→他の変数への値の再割り当て',
  },
  {
    id: 'reliability-5', stage: 3, category: '信度', core: true,
    termJa: '修正済み項目合計相関', reading: 'しゅうせいずみこうもくごうけいそうかん', termZh: '校正题总相关', abbr: 'CITC',
    explanationZh: '某题与删去该题后总分的相关。', spssLabel: '分析→尺度→信頼性分析 → 項目合計統計量→修正済み項目合計相関',
  },
  {
    id: 'reliability-6', stage: 3, category: '信度', core: false,
    termJa: '項目削除時のα', reading: 'こうもくさくじょじのあるふぁ', termZh: '删题后α',
    explanationZh: '去掉指定题目重新计算的一致性系数。', spssLabel: '分析→尺度→信頼性分析 → 項目が削除された場合の Cronbach のアルファ',
  },
  {
    id: 'factor-1', stage: 3, category: '因子', core: true,
    termJa: '探索的因子分析', reading: 'たんさくてきいんしぶんせき', termZh: '探索性因子分析', abbr: 'EFA',
    explanationZh: '用较少的潜在维度解释多个观测指标的共同变化。', spssLabel: '分析→次元分解→因子分析 → 因子抽出',
  },
  {
    id: 'factor-2', stage: 3, category: '因子', core: true,
    termJa: '標本妥当性の測度', reading: 'ひょうほんだとうせいのそくど', termZh: '取样适切性指标', abbr: 'KMO',
    explanationZh: '用简单相关和偏相关判断提取因子的适宜程度。', spssLabel: '分析→次元分解→因子分析 → 記述統計→KMO と Bartlett の球面性検定',
  },
  {
    id: 'factor-3', stage: 3, category: '因子', core: true,
    termJa: '固有値', reading: 'こゆうち', termZh: '特征值',
    explanationZh: '在相关矩阵主成分分析中表示各成分的方差。', spssLabel: '分析→次元分解→因子分析 → 説明された分散の合計→初期の固有値',
  },
  {
    id: 'factor-4', stage: 3, category: '因子', core: true,
    termJa: 'スクリープロット', reading: 'すくりーぷろっと', termZh: '碎石图',
    explanationZh: '观察特征值下降速度的变化来辅助确定维度数。', spssLabel: '分析→次元分解→因子分析 → 因子抽出→スクリープロット',
  },
  {
    id: 'factor-5', stage: 3, category: '因子', core: true,
    termJa: '因子負荷量', reading: 'いんしふかりょう', termZh: '因子载荷',
    explanationZh: '描述观测指标与因子的联系。', spssLabel: '分析→次元分解→因子分析 → 回転後の因子行列',
  },
  {
    id: 'factor-6', stage: 3, category: '因子', core: false,
    termJa: 'バリマックス回転', reading: 'ばりまっくすかいてん', termZh: '方差最大正交旋转',
    explanationZh: '保持正交并让每列载荷大小更分明。', spssLabel: '分析→次元分解→因子分析 → 回転→バリマックス',
  },
  {
    id: 'factor-7', stage: 3, category: '因子', core: false,
    termJa: '主因子法', reading: 'しゅいんしほう', termZh: '主轴因子法',
    explanationZh: '从指标间共享的变异提取因子。', spssLabel: '分析→次元分解→因子分析 → 因子抽出→主因子法',
  },
  {
    id: 'factor-8', stage: 3, category: '因子', core: false,
    termJa: '主成分分析', reading: 'しゅせいぶんぶんせき', termZh: '主成分分析', abbr: 'PCA',
    explanationZh: '将多个变量组合成少数保留较多总变异的新指标。', spssLabel: '分析→次元分解→因子分析 → 因子抽出→主成分分析',
  },
  {
    id: 'factor-9', stage: 3, category: '因子', core: false,
    termJa: '共通性', reading: 'きょうつうせい', termZh: '共同度',
    explanationZh: '保留因子解释某个标准化指标方差的比例。', spssLabel: '分析→次元分解→因子分析 → 共通性→因子抽出後',
  },
  {
    id: 'cluster-1', stage: 3, category: '聚类', core: true,
    termJa: '階層的クラスター分析', reading: 'かいそうてきくらすたーぶんせき', termZh: '层次聚类',
    explanationZh: '通过一系列合并形成嵌套的群。', spssLabel: '分析→分類 → 階層クラスター分析',
  },
  {
    id: 'cluster-2', stage: 3, category: '聚类', core: true,
    termJa: 'デンドログラム', reading: 'でんどろぐらむ', termZh: '树状图',
    explanationZh: '展示各对象合并顺序和相对距离。', spssLabel: '分析→分類 → 階層クラスター分析→作図→デンドログラム',
  },
  {
    id: 'cluster-3', stage: 3, category: '聚类', core: true,
    termJa: 'Ward法', reading: 'うぉーどほう', termZh: '沃德法',
    explanationZh: '每次选择使组内平方和增加最少的合并。', spssLabel: '分析→分類 → 階層クラスター分析→方法→Ward法',
  },
  {
    id: 'cluster-4', stage: 3, category: '聚类', core: true,
    termJa: 'k-means法', reading: 'けーみーんずほう', termZh: 'K均值法',
    explanationZh: '指定群数后反复更新分组和中心。', spssLabel: '分析→分類 → 大規模ファイルのクラスター分析',
  },
  {
    id: 'cluster-5', stage: 3, category: '聚类', core: true,
    termJa: 'クラスター中心', reading: 'くらすたーちゅうしん', termZh: '聚类中心',
    explanationZh: 'K均值法中各群指标均值组成的坐标。', spssLabel: '分析→分類 → 最終クラスタ中心',
  },
  {
    id: 'cluster-6', stage: 3, category: '聚类', core: false,
    termJa: '標準化', reading: 'ひょうじゅんか', termZh: '标准化', abbr: 'z',
    explanationZh: '减去均值再除以标准差使不同单位便于比较。', spssLabel: '分析→記述統計→記述統計量→標準化された値を変数として保存',
  },
  {
    id: 'cluster-7', stage: 3, category: '聚类', core: false,
    termJa: 'ユークリッド距離', reading: 'ゆーくりっどきょり', termZh: '欧氏距离',
    explanationZh: '各坐标差的平方和开根号得到的直线距离。', spssLabel: '分析→分類 → 階層クラスター分析→方法→ユークリッド距離',
  },
]
