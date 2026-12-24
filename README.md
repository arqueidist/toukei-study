# 統計学ラボ｜零基础日语统计学 & SPSS / jamovi 实战站

纯前端零基础日语统计学、SPSS 26/27+ 与 jamovi 实战学习站，包含 12 门交互课程（概念速览、生活类比、公式符号翻译、24 组可切换分步手算例题、易混对比、术语速查卡）、4 个互动实验室、日语读表刷题、9 套模拟经营数据与中日术语大全。

## 在线访问与跨设备使用

- 在线版（GitHub Pages）：`https://arqueidist.github.io/toukei-study/`
- 所有学习进度、软件版本偏好（SPSS 26 / 27+ / jamovi）与深浅色主题设置保存在浏览器本地 `localStorage`；换电脑使用时，点击右上角「进度备份」导出 JSON 并在新电脑导入即可无缝同步。
- 支持 URL Hash 深链（如 `#lesson/t-test`、`#lab/lab-02`、`#quiz/anova`、`#words/有意確率`），刷新页面或浏览器前进/后退可保持当前位置。
- 刷题页支持键盘快捷键：`1`–`4` 选答案、`Enter` 提交/下一题、`H` 切换提示、`E` 切换详解，每轮结束后可一键专项复练本轮错题。
- 如使用 Gemini AI 辅助功能，API Key 仅保存在本机浏览器中，不会写入代码仓库或上传至 GitHub。

## 启动与验证

在 Windows 下使用 Node.js 26.14.0 和 npm 11.21.3。双击 `start.bat` 即可启动并打开 http://localhost:5173 。首次安装依赖需要网络或可用的 npm 缓存。若端口被占用，请先释放端口。关闭服务可在启动窗口按 Ctrl+C。

```powershell
node scripts/generate-datasets.mjs
npm install
npm test
npm run build
npm run preview
```

- 生成脚本由 Node 直接读取可擦除类型的 TypeScript，无需安装依赖。也可执行 `npm run generate:datasets`。固定种子 20261221，每次覆盖两份数据及答案。
- `npm run dev` 启动开发服务。构建产物在 `dist/`，使用相对路径，通过本地 HTTP 服务访问，无需外部 CDN。
- `datasets/` 供本地导入，`public/datasets/` 供网页下载。CSV 使用 UTF-8 BOM、逗号和 CRLF。首行为变量名，第一列为编号，不参与分析。所有案例均为合成数据。
- `src/data/generated-spss-labs.json` 包含变量字典、26 与 27+ 双语菜单、预期表和校验题。按变量字典手动设置值标签和测量尺度。不同版本的译名和双侧概率列可能不同。
- `src/types/toukei.ts` 定义内容契约。后续课程请沿用 descriptive、t-test、chi-square、anova、correlation、regression、reliability、factor 这些 lessonId。第 9 套兼含聚类。

## 统计口径

`src/lib/stats.ts` 接收完整有限数值。矩阵按行存放案例，列为变量。卡方检验输入为频数矩阵，回归自变量不含常数列。配对差按前测减后测。样本方差除以 n−1，t 检验使用双侧概率。Levene 使用组内均值。秩相关使用平均秩和双侧 t 近似。ANOVA 多重比较使用 Tukey–Kramer 学生化极差数值积分及 Bonferroni 校正。

退化输入采用有限占位值。相关无定义时返回 0。检验或模型的 valid 为 false 时不要解释 t、F、p 等占位值。奇异回归不自动筛选变量。完美拟合保留系数和 R²，关闭推断。

第 9 套按相关矩阵提取两个主成分并做 Kaiser 标准化的 Varimax 旋转。聚类用八列原始分和固定种子 42 的 k-means++ 初始中心。SPSS 初始中心可能不同，成分符号、顺序与簇编号也可能变化。核对 KMO、累计贡献率和群组趋势。

`src/lib/lab-results.ts` 从落盘后的数值生成日语表格和答案，保留计算精度。界面显示时再舍入。测试覆盖已知统计基准、退化输入、两份 CSV 的字节一致性与答案复算。
