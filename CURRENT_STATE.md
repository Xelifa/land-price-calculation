# CURRENT_STATE.md

## 当前阶段

**v0.3.2 WebUI 简化（基于 v0.1 no-WebUI 核心引擎）。** 反馈：原"文件测算"页过于复杂。本轮把"手动测算"提为默认 / 首要工作流：去掉顶部 `Menu` 导航与"文件测算"标签，主体直接呈现 `ManualEntryPage`；上传文件路径保留在底部 `Collapse` 折叠面板「高级导入：从 .json / .csv / .xlsx 文件导入」内，展开后仍调用既有 `FileUpload` + `ResultView`（不回到手动表单）。核心计算规则 / 解析器 / 校验器零改动；CLI 演示与适配器保留；既有 304 个 vitest 用例继续全过；`npm run build:web` 成功。

## 已完成

- **本轮新增（v0.3.2 UI 简化）**：
  - [src/ui/App.tsx](src/ui/App.tsx) 移除顶部 `Menu` 导航（"文件测算"/"手动测算"两标签），改为单一页面流：信息条 + `ManualEntryPage` + `Collapse` 折叠面板。
  - `Collapse` 标题：「高级导入：从 .json / .csv / .xlsx 文件导入」，前缀 `FileTextOutlined` 图标；展开后内嵌 `FileUpload` + `ResultView`，上传结果只显示在折叠面板内，不影响主表单状态。
  - Header 副标题更新为「直接在下方表格中填写宗地与建筑面积分项信息，点击『执行测算』即可得到地价结果」。
  - 上传格式帮助弹窗（`UploadFormatHelp`）保持原样，保留在 `FileUpload` 内。
- **本轮新增（v0.3.1 上传格式帮助弹窗）**：
  - 新增 `src/ui/components/UploadFormatHelp.tsx`：AntD `Drawer` + `Button`（question-mark icon，标签"查看上传格式要求"），按要求覆盖：3 种格式 / JSON 顶层 / CSV/xlsx 三段 / parcel 8 必填字段 / prices 8 价格字段 / items 7 必填 + 4 条件字段 / 8 个来源元数据字段 / examples 模板指引。
  - 在 [src/ui/components/FileUpload.tsx](src/ui/components/FileUpload.tsx) 上传区下方挂入帮助入口（`<UploadFormatHelp />`），不改动既有上传行为。
- **本轮新增（v0.3 manual-entry WebUI MVP）**：
  - 新增 `src/ui/components/ManualEntryPage.tsx`：
    - 4 张表单卡片（宗地基础信息 / 市场价格 / 来源元数据 / 建筑面积分项）。
    - 分项表支持 `add` / `delete` / `edit`，覆盖字段：buildingType / gfa / landTermYears / propertyCondition / isGovernmentOwned / isUnderground / commercialFloor / undergroundType / isAffordableHousing / affordableHousingType / isIndustryOriented / industryProjectType / isSupportingFacility / supportingFacilityType / isCapacityIncrease / applicablePriceType / remark / id。
    - 默认值：1 个住宅分项 10000 ㎡ / 70 年 / 允许分割转让 / 10000 ㎡ 用地 / 30000 ㎡ 总建筑面积 / 住宅市场价 25000 元/㎡。
    - 「执行测算」按钮触发：装配 `DemoNewSupplyFile` → 调既有 `calculateNewSupplyLandPrice` → `ResultView` 渲染。
  - 新增 `src/ui/adapters/runNewSupplyInput.ts`（浏览器侧桥接；零规则复制）。
  - 抽出 `src/ui/adapters/buildInlineMarkdown.ts`（共享 inline Markdown 渲染；被文件上传 + 手动测算两路径复用）。
  - `src/ui/App.tsx` 顶部新增 AntD `Menu` 导航：「文件测算」/「手动测算」；保留 v0.2 文件上传路径不变。
- 验收：`npm run build` clean；`npm test` 18 文件 304 用例全过；`npm run build:web` 成功（`dist-web/` 单一 chunk ~2.05 MB / gzip ~619 KB）。
- **v0.2 文档**：新增 `docs/WEBUI_USAGE.md`（启动、上传、4 个示例测试、结果标签页、下载、故障排除）+ `README.md` WebUI 章节。
- 验收：`npm run build` clean；`npm test` 18 文件 304 用例全过；`npm run build:web` 成功（`dist-web/index.html` + 单一 chunk ~2 MB / gzip ~600 KB，含 AntD + react + exceljs；体积优化为下一轮待办）。
- `MarketPriceSet` 官方来源元数据字段（marketPriceSource / marketPriceYear / valuationDate / effectiveDate / standardParcelCode / benchmarkZoneCode / officialQueryUrl / priceSourceRemark）已在 `src/types/market-price.ts` 定义，Markdown 导出（84–91 行）、xlsx 导出（59–66 行）、运行时校验（843–899 行）全部接入。
- **v0.1 收尾**：修复 `validate.ts` info 级消息误判为 blocking 的 bug（`errors.length === 0` → `hasBlockingErrors()`），304 测试全部通过；新增 `RELEASE_NOTES.md`。

按本轮任务要求：
- 核心引擎零改动（仅一处：`src/demo/input.ts` 把 `loadDemoFile` 拆到 `src/demo/load-node.ts`，以避免 Web bundle 引入 `node:fs`；CLI / vitest / 测试 barrel re-export 不变）。
- 仅实现文件上传 + 引擎执行路径；不实现手动表单、地图、登录、数据库、留用土地、城市更新、历史遗留模块；不抓取 / 不调用官方查询网站。

## 已完成

- **本轮新增（v0.2 WebUI File-Based MVP）**：
  - 新增依赖：`react@18.3.1`、`react-dom@18.3.1`、`@types/react`、`@types/react-dom`、`@vitejs/plugin-react@4.3.4`、`antd@5.21.6`（devDependencies）；Vite 5 已通过 vitest 间接存在。
  - 新增 `index.html`、`vite.config.ts`、`tsconfig.web.json`；`tsconfig.json` 显式排除 `src/ui/**` 以保留核心 `npm run build`。
  - 新增 `src/ui/`：
    - `main.tsx` — React entry，`createRoot` + StrictMode。
    - `App.tsx` — 顶层布局（AntD `Layout`），按计算类型分发渲染。
    - `components/FileUpload.tsx` — AntD `Upload.Dragger`，支持 .json / .csv / .xlsx；附带"加载内置示例"按钮用于冒烟测试。
    - `components/ResultView.tsx` — 展示计算类型 chip、汇总（总地价 / 应补缴地价 / 应付费用 / 年租金 / 计价面积 / 楼面地价）、校验消息（error/warning/info 三类 Tabs）、市场价格来源元数据、分项表、系数链表、Markdown 预览（可复制）；导出按钮来自 `availableExports()`。
    - `adapters/runFile.ts` — 浏览器侧桥接：分发到既有 `parseDemoJson` / `parseNewSupplyCsv` / `parseNewSupplyXlsx` + 7 个计算函数；零规则复制。
    - `adapters/downloadExport.ts` — 浏览器侧桥接：复用既有 `format*Result` / `formatItemResultsCsv` / `formatChangePremiumCsv` / `formatBatchCsv` / `formatItemResultsXlsx`，外加 `URL.createObjectURL` 触发下载。
  - 新增 npm scripts：`dev:web`（`vite`）、`build:web`（`vite build`）。
  - 新增 `docs/WEBUI_USAGE.md`（启动、上传、4 个示例测试、结果标签页、下载、故障排除）+ `README.md` WebUI 章节。
- 验收：`npm run build` clean；`npm test` 18 文件 304 用例全过；`npm run build:web` 成功（`dist-web/index.html` + 单一 chunk ~2 MB / gzip ~600 KB，含 AntD + react + exceljs；体积优化为下一轮待办）。
- `MarketPriceSet` 官方来源元数据字段（marketPriceSource / marketPriceYear / valuationDate / effectiveDate / standardParcelCode / benchmarkZoneCode / officialQueryUrl / priceSourceRemark）已在 `src/types/market-price.ts` 定义，Markdown 导出（84–91 行）、xlsx 导出（59–66 行）、运行时校验（843–899 行）全部接入。
- **v0.1 收尾**：修复 `validate.ts` info 级消息误判为 blocking 的 bug（`errors.length === 0` → `hasBlockingErrors()`），304 测试全部通过；新增 `RELEASE_NOTES.md`。

按 `.claude/commands/continue-to-mvp.md` 的目标清单与本轮用户要求（仅文档化收尾）：
1. 临时用地使用费 / 短期租赁 — ✓
2. 竣工超面积 130% — ✓
3. Excel / xlsx 输入与输出 — ✓
4. （**WebUI 按用户指令排除**） — N/A
5. 最终回归与可运行性 — ✓
6. 所有已完成模块的 demo 脚本与示例 — ✓
7. **本轮：仅文档化（无代码改动）** — ✓

未实现且按指令显式排除：留用土地 / 城市更新 / 历史遗留模块、WebUI。

## 已完成

- `MarketPriceSet` 官方来源元数据字段（marketPriceSource / marketPriceYear / valuationDate / effectiveDate / standardParcelCode / benchmarkZoneCode / officialQueryUrl / priceSourceRemark）已在 `src/types/market-price.ts` 定义，Markdown 导出（84–91 行）、xlsx 导出（59–66 行）、运行时校验（843–899 行）全部接入。
- **本轮收尾**：修复 `validate.ts` info 级消息误判为 blocking 的 bug（`errors.length === 0` → `hasBlockingErrors()`），304 测试全部通过；新增 `RELEASE_NOTES.md`。
- 已整理低 token 工作流文件结构（CLAUDE.md / PROJECT_INDEX.md / CURRENT_STATE.md / ACTIVE_TASK.md）。
- 已拆分规则文件：
  - `rules/RULES_CORE.md`
  - `rules/FACTOR_TABLES_MVP.md`
  - `rules/RULES_CHANGE_PREMIUM.md`
  - `rules/RULES_INDUSTRIAL.md`
  - `rules/RULES_RESERVED_SPECIAL.md`
- 已拆分计算逻辑文件：
  - `logic/CALCULATION_MVP.md`
  - `logic/CALCULATION_CHANGE_PREMIUM.md`
  - `logic/CALCULATION_INDUSTRIAL.md`
- 已创建 minimal TypeScript core 项目骨架（无 WebUI、无 React、无 Vite），使用 `tsx` watch + `tsc` build + `vitest` test。
- 已按 `docs/DATA_SCHEMA.md` 实现 `src/types/`。
- 已按 `rules/FACTOR_TABLES_MVP.md` 实现 `src/data/`。
- 已实现新供应土地 MVP 计算与变更补缴计算（`src/logic/`）。
- 已实现 JSON demo runner、Markdown 导出、运行时 JSON 输入校验、批量 JSON 输入、CSV / xlsx 输入 / 输出。
- 已接入产业发展导向 / 产业项目类型系数、产业用地提高容积（M1/M0/W1/W0）、重点产业项目租赁用地年租金（20 年期地价 × 3%）、临时用地 / 短期租赁、竣工超面积（130%）。
- 8 个 top-level JSON kinds 全部支持（new-supply / change-premium / excess-gfa / temporary-use / short-term-lease / lease-rent / capacity-increase / batch），各有示例 JSON + demo 脚本 + Markdown 导出。
- **本轮（仅文档）**：
  - 重写 `README.md` 为项目入口：概览、快速开始、10 个 demo 命令一览、模块支持表、仓库结构、已知限制链接。
  - 新增 `docs/USAGE_GUIDE.md`：prereqs → 测试 → 单 demo → 自定义输入（JSON / CSV / xlsx）→ 读报告 → 编程式使用 → CI → 故障排除。
  - 新增 `docs/MODULE_MATRIX.md`：8 个计算模块的 status / 引擎函数 / demo 脚本 / 示例文件矩阵；4 个输入/输出层覆盖矩阵；10 个基础系数覆盖矩阵；校验清单。
  - 新增 `docs/KNOWN_LIMITATIONS.md`：10 节，包括 WebUI / 留用 / 城更 / 历史遗留排除、半实现项（项目修正系数硬编码 1、超额 GFA 合同产权条件）、校验范围、输入格式差距、库打包、UI 导出差距、性能、i18n、引擎边角情况。
  - 新增 `examples/README.md`：所有 8 个 JSON 示例 + CSV / xlsx 模板 + 输出的索引；运行说明；自制输入的工作流。
- 验收：当前 `npm run build` clean；`npm test` 287/287 passed（覆盖 17 个测试文件）；10 个 demo 脚本均成功（new-supply / change-premium / batch / csv-new-supply / xlsx-new-supply / excess-gfa / temporary-use / short-term-lease / lease-rent / capacity-increase）。

## 已完成

- 已整理低 token 工作流文件结构（CLAUDE.md / PROJECT_INDEX.md / CURRENT_STATE.md / ACTIVE_TASK.md）。
- 已拆分规则文件：
  - `rules/RULES_CORE.md`
  - `rules/FACTOR_TABLES_MVP.md`
  - `rules/RULES_CHANGE_PREMIUM.md`
  - `rules/RULES_INDUSTRIAL.md`
  - `rules/RULES_RESERVED_SPECIAL.md`
- 已拆分计算逻辑文件：
  - `logic/CALCULATION_MVP.md`
  - `logic/CALCULATION_CHANGE_PREMIUM.md`
  - `logic/CALCULATION_INDUSTRIAL.md`
- 已创建 minimal TypeScript core 项目骨架（无 WebUI、无 React、无 Vite），使用 `tsx` watch + `tsc` build + `vitest` test。
- 已按 `docs/DATA_SCHEMA.md` 实现 `src/types/`。
- 已按 `rules/FACTOR_TABLES_MVP.md` 实现 `src/data/`。
- 已实现新供应土地 MVP 计算与变更补缴计算（`src/logic/`）。
- 已实现 JSON demo runner、Markdown 导出、运行时 JSON 输入校验、批量 JSON 输入、CSV / xlsx 输入 / 输出。
- 已接入产业发展导向 / 产业项目类型系数、产业用地提高容积（M1/M0/W1/W0）、重点产业项目租赁用地年租金（20 年期地价 × 3%）、临时用地 / 短期租赁、竣工超面积（130%）。
- **本轮新增**：所有已完成模块的 demo 脚本 + 示例 JSON + Markdown 导出 + 验证 + 测试。
  - `src/demo/input.ts` 扩展 `DemoFile` 联合：`DemoExcessGfaFile` / `DemoTemporaryUseFile` / `DemoLeaseRentFile` / `DemoCapacityIncreaseFile`；`DemoCalculationType` 增加 `"excess-gfa"` / `"temporary-use"` / `"short-term-lease"` / `"lease-rent"` / `"capacity-increase"`。
  - `src/demo/validate.ts` 新增 4 个 `validate*` 辅助：`validateExcessGfa` / `validateTemporaryUse` / `validateLeaseRent` / `validateCapacityIncrease`；`validateDemoFile` 顶层分发增加 5 个分支；`planningConfirmed` / `landTermYears` / `temporaryUserType` / `mainIndustrialLandType` 字段单独校验。
  - `src/demo/index.ts` 同步 re-export 新类型与 4 个计算函数。
  - `src/export/markdown.ts` 新增 4 个顶层报告函数：`formatExcessGfaResult` / `formatTemporaryUseResult` / `formatLeaseRentResult` / `formatCapacityIncreaseResult`。
  - `src/demo/runner.ts` 在 `runJson` 中增加 5 个 dispatch 分支：调用对应计算函数并写入对应 Markdown 报告。
  - `examples/` 新增 5 个示例 JSON：
    - `excess-gfa.sample.json`（planningConfirmed=true，20k→26k ㎡）
    - `temporary-use.sample.json`（landTermYears=3, userType=普通）
    - `short-term-lease.sample.json`（landTermYears=5, userType=普通）
    - `lease-rent.sample.json`（重点产业项目 + 联合申请）
    - `capacity-increase.sample.json`（M0 配套商业 100% + 辅助 0%）
  - `package.json` 新增 5 个 npm 脚本：
    - `npm run demo:excess-gfa`
    - `npm run demo:temporary-use`
    - `npm run demo:short-term-lease`
    - `npm run demo:lease-rent`
    - `npm run demo:capacity-increase`
- 已新增测试 `tests/extra-demos.test.ts`（19 项）：5 个 valid 解析、5 个 invalid shape、4 个 Markdown 报告内容、4 个 dispatch 端到端。
- 验收：当前 `npm run build` clean；`npm test` 287/287 passed（覆盖 17 个测试文件）；10 个 demo 脚本（`new-supply` / `change-premium` / `batch` / `csv-new-supply` / `xlsx-new-supply` / `excess-gfa` / `temporary-use` / `short-term-lease` / `lease-rent` / `capacity-increase`）均成功。

## 已完成

- 已整理低 token 工作流文件结构（CLAUDE.md / PROJECT_INDEX.md / CURRENT_STATE.md / ACTIVE_TASK.md）。
- 已拆分规则文件：
  - `rules/RULES_CORE.md`
  - `rules/FACTOR_TABLES_MVP.md`
  - `rules/RULES_CHANGE_PREMIUM.md`
  - `rules/RULES_INDUSTRIAL.md`
  - `rules/RULES_RESERVED_SPECIAL.md`
- 已拆分计算逻辑文件：
  - `logic/CALCULATION_MVP.md`
  - `logic/CALCULATION_CHANGE_PREMIUM.md`
  - `logic/CALCULATION_INDUSTRIAL.md`
- 已创建 minimal TypeScript core 项目骨架（无 WebUI、无 React、无 Vite），使用 `tsx` watch + `tsc` build + `vitest` test。
- 已按 `docs/DATA_SCHEMA.md` 实现 `src/types/`。
- 已按 `rules/FACTOR_TABLES_MVP.md` 实现 `src/data/`。
- 已实现新供应土地 MVP 计算与变更补缴计算（`src/logic/`）。
- 已实现 JSON demo runner、Markdown 导出、运行时 JSON 输入校验、批量 JSON 输入、CSV / xlsx 输入 / 输出。
- 已接入产业发展导向 / 产业项目类型系数、产业用地提高容积（M1/M0/W1/W0）、重点产业项目租赁用地年租金（20 年期地价 × 3%）。
- 本轮新增：
  - **临时用地使用费 / 短期租赁**（`RULES_INDUSTRIAL.md` §5 末段 + §6）：`src/logic/temporary-use.ts` — `calculateTemporaryUseFee(input)` 复用新供应引擎，仅对年期与"政府主体"做处理。
  - **竣工超面积 130%**（`RULES_CHANGE_PREMIUM.md` §6）：`src/logic/excess-gfa.ts` — `EXCESS_GFA_RATIO = 1.3`；`calculateExcessGfaPremium(input)` 复用 change-premium 并 × 1.3；`planningConfirmed=false` 时发 warning。
  - **Excel / xlsx 输入**（`src/demo/xlsx-input.ts`）：`parseNewSupplyXlsx(buffer)` — 三表 `PARCEL` / `PRICES` / `ITEMS` 解析后通过 `validateDemoFile` 复用既有结构校验；与 CSV 输入共用同一域模型。
  - **Excel / xlsx 输出**（`src/export/xlsx.ts`）：`formatItemResultsXlsx(result)` — 三表 `Items` / `FactorChains` / `Summary`；数值类型直接写为 Excel 数字（非字符串）。
  - **导出增强**（`src/export/csv.ts` 新增）：
    - `formatChangePremiumCsv(result)` — 变更前/后/差额/premium 逐项 + TOTAL 行。
    - `formatBatchCsv(cases)` — 批量案例汇总（含 index / title / 类型 / 宗地地价 / 应补缴地价 / 校验消息数 / 状态）。
  - **Runner 扩展**（`src/demo/runner.ts`）：按扩展名分发 `.csv` / `.xlsx` / `.json`；xlsx 路径独立 async 桥接，避免 sync `process.exit` 在 await 完成前返回；stderr 摘要行。
  - **辅助脚本**（`scripts/build-xlsx-sample.ts`）：从 `examples/new-supply.sample.json` 生成 `examples/new-supply.template.xlsx`，便于演示与回归。
  - **新 npm scripts**：
    - `npm run demo:xlsx-new-supply`
- 已新增测试：`tests/temporary-use.test.ts`（10）、`tests/excess-gfa.test.ts`（9）、`tests/xlsx.test.ts`（11）、`tests/csv-export.test.ts`（8）。
- 验收：当前 `npm run build` clean；`npm test` 268/268 passed（覆盖 16 个测试文件）；5 个 demo 脚本（`demo:new-supply` / `demo:change-premium` / `demo:batch` / `demo:csv-new-supply` / `demo:xlsx-new-supply`）均成功；`npm run dev` 在早期轮次已确认可启动并打印启动横幅。

## 已完成

- 已整理低 token 工作流文件结构。
- 已重写 `CLAUDE.md`，改为每轮只读 4 个必读文件。
- 已新增 `PROJECT_INDEX.md`。
- 已新增 `ACTIVE_TASK.md`。
- 已拆分规则文件：
  - `rules/RULES_CORE.md`
  - `rules/FACTOR_TABLES_MVP.md`
  - `rules/RULES_CHANGE_PREMIUM.md`
  - `rules/RULES_INDUSTRIAL.md`
  - `rules/RULES_RESERVED_SPECIAL.md`
- 已拆分计算逻辑文件：
  - `logic/CALCULATION_MVP.md`
  - `logic/CALCULATION_CHANGE_PREMIUM.md`
  - `logic/CALCULATION_INDUSTRIAL.md`
- 已创建 minimal TypeScript core 项目骨架。
- 已按 `docs/DATA_SCHEMA.md` 实现 `src/types/`。
- 已按 `rules/FACTOR_TABLES_MVP.md` 实现 `src/data/`。
- 已实现新供应土地 MVP 计算与变更补缴计算（`src/logic/`）。
- 已实现 JSON demo runner、Markdown 导出、运行时 JSON 输入校验、批量 JSON 输入、CSV 输入 / 输出。
- 已接入产业发展导向与产业项目类型两个基础修正系数。
- 已实现产业用地提高容积（M1/M0/W1/W0）的按比例计收。
- 本轮新增重点产业项目租赁用地年租金（`RULES_INDUSTRIAL.md` §5）：
  - `src/types/lease-rent.ts`（新文件）：
    - `KEY_INDUSTRIAL_LEASE_TERM_YEARS = 20`（常量）。
    - `KEY_INDUSTRIAL_LEASE_ANNUAL_RATIO = 0.03`（常量）。
    - `KeyIndustrialLeaseAnnualRentInput`：与 `CalculateNewSupplyInput` 同形（parcel / prices / items）。
    - `KeyIndustrialLeaseAnnualRentResult`：含 `baseResult`（完整的 20 年期 CalculationResult）、`twentyYearLandPrice`（baseResult.totalLandPrice）、`annualRent`（× 3%）、`validationMessages`、`note`。
  - `src/types/index.ts` 同步 re-export。
  - `src/logic/lease-rent.ts`（新文件）：
    - `calculateKeyIndustrialLeaseAnnualRent(input)`：克隆每个 item 并把 `landTermYears` 强制为 20，再调 `calculateNewSupplyLandPrice`；最终 `annualRent = twentyYearLandPrice × 0.03`。
    - 产业发展导向 / 产业项目类型系数已经接入 `calculateItem`（前几轮已实现），本函数自然继承；配套商业（`isSupportingFacility && supportingFacilityType === "配套商业"`）在现有 `getIndustryOrientationFactor` / `getIndustryProjectTypeFactor` 中早返回 1，因此**自动满足"配套商业不享受折扣"**的规则要求。
    - 当输入中存在 配套商业 时，结果附 `note`："配套商业（…）按 RULES_INDUSTRIAL.md §2/§3 规则 1 不享受产业修正折扣。"。
    - 顶层叠加一条 info 消息说明 3% 规则。
  - `src/logic/index.ts` 同步 re-export 函数与两个常量。
- 已新增 `tests/lease-rent.test.ts`：18 项用例覆盖
  - 常量值（20 年、3%）。
  - 20 年期强制覆盖：忽略 `landTermYears=30/40/50` 输入，年期系数 K 与二十年期严格匹配。
  - 3% 年租金：`annualRent === twentyYearLandPrice × 0.03`；顶层 info 提示 3% 规则。
  - 产业系数自动应用：联合申请 0.6 / 单一意向单位 0.7 / 总部项目 0.7 / 一般产业项目 1（分别 × 0.5 orientation），各综合系数 = industry × K(20yr)。
  - 配套商业排除：两个产业系数都为 1；note 字段列出 item id；非 配套商业 的其他 supportingFacilityType 不享受排除；无 配套商业 时 note 为 undefined。
  - 多分项求和、`baseResult` 保留完整系数链、缺少价格时 error、政府产权分项为 0 不影响其它分项。
- 验收：当前 `npm run build` clean；`npm test` 230/230 passed（bootstrap 1 + factor-tables 23 + new-supply 32 + change-premium 19 + export-markdown 12 + demo-input 10 + demo-validate 32 + demo-batch 15 + csv 18 + industrial-factors 26 + capacity-increase 24 + lease-rent 18）；四个 demo 脚本（`new-supply` / `change-premium` / `batch` / `csv-new-supply`）均成功。

## 当前未完成

- 留用土地、城市更新、历史遗留的"完整测算"未实现；变更补缴对这两类项目仍以 warning 形式提示，城市更新 / 留用土地 / 棚户区改造项目下产业系数被强制为 1。
- 划拨方式供应、协议免地价后符合划拨情形、协议供应非商品性质住宅批准转让等"特殊情形"仅在规则文件中记录；MVP 中未做自动判断。
- WebUI（React + Vite）按本轮用户指令**不实现**。下一轮如需开启，README / USAGE_GUIDE / MODULE_MATRIX 已有明确占位。
- 商业办公价格兜底当前采用 `CALCULATION_MVP.md` §10 方案二（用办公价格 + 商业楼层系数 1），结果中以 `info` 提示 + 公式说明解释；后续 UI 需保留该提示。
- `MarketPriceSet.m0`（新型产业）与 `industrial` 等可能存在用户录入口径差异，待数据导入对齐。
- 竣工超面积"产权条件按合同约定"当前依赖用户在 before 侧录入合同产权条件；如需强制兜底，可加一条 after-side property-condition 重写逻辑（暂未做）。
- xlsx 输出当前只覆盖 new-supply 一种结果类型；change-premium / batch / 新模块的 xlsx 导出可作为下一轮增强。
- CSV 输入路径当前仅支持 new-supply；change-premium / 其它计算类型的 CSV 输入模板暂未实现。
- 批量 runner 当前对部分失败的 batch 总是 exit 0；如未来 CLI 想要 `--strict-batch`（任一 item 失败即非零退出）可在此基础上扩展。
- 项目尚未发布为 npm 包；当前消费者应通过 CLI 或直接 import `src/` 引用。下一轮发布前需要补 `package.json` 的 `exports` 字段与 `files` 白名单。

## 当前建议下一步

视任务选择继续推进：

1. 阶段 3：产业 / 产业用地提高容积模块（`logic/CALCULATION_INDUSTRIAL.md`）。
2. 阶段 4：租赁用地年租金、临时用地使用费、竣工超面积。
3. 阶段 5–6：留用土地、城市更新（仅在产品范围明确需要时再启动；默认只做 warning）。
4. 阶段 7 进阶：Word / PDF 导出（当前已具备 Markdown / JSON）。
5. 视任务需要引入 React + Vite 体系（参考 `docs/UI_FLOW.md`）。
6. 任何阶段开始前先确认 `ACTIVE_TASK.md` 的本轮任务类型，再按 `PROJECT_INDEX.md` 决定读取哪些规则 / 逻辑 / 测试文件，避免全量读取。

## 当前已知风险

1. 土地市场价格不能由系统自动生成。
2. 城市更新和留用土地规则复杂，MVP 不应完整实现。
3. 商业楼层修正存在办公价格兜底规则。
4. 保障性住房不适用产权条件修正系数。
5. 产业发展导向和产业项目类型需要证明文件或项目认定依据。

## 更新规则

Claude Code 每完成一轮开发，必须更新本文件，至少更新：

1. 当前阶段。
2. 已完成内容。
3. 未完成内容。
4. 已知问题。
5. 下一步建议。
