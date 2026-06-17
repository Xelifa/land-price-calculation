# MODULE_MATRIX

Status of every calculation module as of the no-WebUI MVP.

Legend: ✓ done · △ partial (warning only) · ✗ not implemented · N/A not in scope

## 1. Core calculation flow

| Module | Status | Engine function | Demo script | Example file |
|---|---|---|---|---|
| 新供应土地测算 (new-supply) | ✓ | `calculateNewSupplyLandPrice` | `demo:new-supply` | `new-supply.sample.json` |
| 变更补缴 (change-premium) | ✓ | `calculateChangePremium` | `demo:change-premium` | `change-premium.sample.json` |
| 批量测算 (batch) | ✓ | `runBatch` (in `runner.ts`) | `demo:batch` | `batch.sample.json` |

## 2. Per-RULES_INDUSTRIAL modules

| Module | Status | Engine function | Demo script | Example file |
|---|---|---|---|---|
| 产业发展导向修正系数 (orientation 0.5) | ✓ | `getIndustryOrientationFactor` (in `calculateItem`) | covered by `demo:new-supply` etc. | — |
| 产业项目类型修正系数 (0.6 / 0.7) | ✓ | `getIndustryProjectTypeFactor` (in `calculateItem`) | covered by `demo:lease-rent` | `lease-rent.sample.json` |
| 产业用地提高容积 M1/M0/W1/W0 | ✓ | `calculateChangePremiumWithCapacityIncrease` | `demo:capacity-increase` | `capacity-increase.sample.json` |
| 重点产业项目租赁用地年租金 (20 年 × 3%) | ✓ | `calculateKeyIndustrialLeaseAnnualRent` | `demo:lease-rent` | `lease-rent.sample.json` |
| 临时用地使用费 (RULES_INDUSTRIAL §6) | ✓ | `calculateTemporaryUseFee` | `demo:temporary-use` | `temporary-use.sample.json` |
| 短期租赁 (RULES_INDUSTRIAL §5 末段) | ✓ | `calculateTemporaryUseFee` (alias `short-term-lease`) | `demo:short-term-lease` | `short-term-lease.sample.json` |

## 3. Per-RULES_CHANGE_PREMIUM modules

| Module | Status | Engine function | Demo script | Example file |
|---|---|---|---|---|
| 竣工超面积 130% | ✓ | `calculateExcessGfaPremium` | `demo:excess-gfa` | `excess-gfa.sample.json` |
| 留用土地 | △ | engine emits `warning` and falls through to change-premium | — | — |
| 城市更新 | △ | engine emits `warning` and falls through to change-premium | — | — |
| 协议免地价 / 划拨 / 历史特殊情形 | △ | not implemented; surfaces as `info` note when relevant | — | — |

## 4. Input / output layers

| Layer | Status | Files | Notes |
|---|---|---|---|
| JSON input | ✓ | `src/demo/input.ts`, `validate.ts` | All 8 top-level kinds + batch |
| CSV input (new-supply only) | ✓ | `src/demo/csv-input.ts` | Three-section template; CLI dispatch on `.csv` |
| xlsx input (new-supply only) | ✓ | `src/demo/xlsx-input.ts` | Three-sheet workbook; CLI dispatch on `.xlsx` |
| Markdown export | ✓ | `src/export/markdown.ts` | One top-level `formatXxxResult` per module |
| CSV export | ✓ | `src/export/csv.ts` | `formatItemResultsCsv` (new-supply), `formatChangePremiumCsv`, `formatBatchCsv` |
| xlsx export | ✓ | `src/export/xlsx.ts` | `formatItemResultsXlsx` (new-supply) |
| WebUI (React + Vite) | ✗ | N/A | Not in MVP scope per project owner |

## 5. Factor coverage (per RULES_FACTOR_TABLES_MVP)

| Factor | Status | Helper |
|---|---|---|
| 建筑类型 (1 / 0.6 / 0.5 / 0.4 / 0.3 / 0.1) | ✓ | `getBuildingTypeFactor` |
| 土地使用年期 (r/n formula) | ✓ | `calculateLandTermFactor` |
| 产权条件 (type1..type11to15 table) | ✓ | `getPropertyConditionFactor` |
| 保障性住房 (0.01 / 0.04 / 0.2 / 配售型 → error) | ✓ | `getAffordableHousingFactor` |
| 地上商业楼层 (1 / 0.6 / 0.5 / 0.4) | ✓ | `getCommercialFloorFactor` |
| 地下空间 (0.1 / 0.3) | ✓ | `getUndergroundSpaceFactor` |
| 商业办公价格兜底 | ✓ | `applyCommercialOfficePriceFloor` |
| 产业发展导向 (0.5 / 1) | ✓ | `getIndustryOrientationFactor` |
| 产业项目类型 (0.6 / 0.7 / 1) | ✓ | `getIndustryProjectTypeFactor` |
| 项目修正系数（棚改 / 留用 / 城更） | △ | hard-coded to 1; surface as `warning` when projectType is one of 城市更新 / 留用土地 / 棚户区改造 |

## 6. Validation surface

| Check | Where | Level |
|---|---|---|
| 类型 / 范围 / 枚举 | `src/demo/validate.ts` | `error` → blocks input |
| 配套商业不享受产业折扣 | engine | `info` note |
| 留用 / 城更 / 棚改 排除产业折扣 | engine | `warning` |
| 政府或政府有关部门临时用地不计费 | engine | `info` note |
| 竣工超面积未确认 | engine | `warning` |
| 配售型保障性住房 | engine | `error` (refuses to auto-calculate) |
| 商业楼层办公价格兜底 | engine | `info` / `warning` (depending on price availability) |
