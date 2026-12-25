# 项目进度
最后更新  2026-12-25 13:38 +08:00 · Antigravity

当前阶段
- **Wave 2 科研实战升级已推送至 `origin/main`**：新增社科/语言学小样本实验室、统计结果→日文纪要/APA 一句话生成器，并移植 `jingying-v4` 的 FSRS-4.5 错题回炉机制，触发 GitHub Pages 自动部署。

本次完成与关键路径
- **社科/语言学小样本实验室**：在 `src/lib/stats.ts` 新增 `fisherExactTest`、`mannWhitneyU`、`contingencyEffectSize`（$\varphi$ / Cramér's $V$）、`cohenKappa`、`itemTotalCorrelations`；新增 `src/components/visualizers/SmallSampleLab.tsx`（含 2×2 精确检验、非参数秩条、1×–10× 样本量倍数不变性滑块、编码者一致率偏态陷阱、Cronbach's $\alpha$ 反向题诊断），挂载 `#tools/small-sample`。
- **日文纪要 / APA 7th 一句话生成器**：新增 `src/lib/report-generator.ts` 与 `src/components/visualizers/ReportGeneratorLab.tsx`（覆盖 10 类 SPSS/jamovi 检验、日文纪要体与 APA 7th 规范句、逐符号拆解表与输入范围校验），挂载 `#tools/report`。
- **FSRS-4.5 错题回炉**：移植 `src/lib/fsrs.ts` 与 `src/lib/useFsrsNow.ts`，在 `src/components/QuizView.tsx`、`src/App.tsx` 上线到期回炉模式（`#quiz/fsrs`）、4 档自评微调与自动到期刷新；`src/lib/storage.ts` 与 `BackupModal.tsx` 向后兼容 v1 备份且永不含 API Key。
- **验证与 Codex Review**：新增 3 套单测（`tests/small-sample-stats.test.ts`、`tests/report-generator.test.ts`、`tests/fsrs.test.ts`），`npm test` **65/65 通过**，`npm run build` 0 错误；`datasets/` 与 `public/datasets/` 零改动、零外链 CDN。经 Codex Review 修复到期计数定时刷新、输入越界拦截、Fisher 期望频数中性表述与未定义 $\kappa$ 门控 4 项问题。

未完成或卡点
- 无阻塞项；已提交并推送至 `origin/main`。

下一步
- 等待 GitHub Pages 构建完成后，访问线上站点抽查小样本实验室、报告生成器与 FSRS 错题回炉。
