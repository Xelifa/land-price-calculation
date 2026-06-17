# USAGE_GUIDE

End-to-end usage of the no-WebUI MVP, from the command line.

## 1. Prerequisites

- Node.js ≥ 20 (the project ships ESM TypeScript and uses `tsx`).
- `npm install` once after cloning.

## 2. Run the test suite

```bash
npm test
```

This runs `vitest run` and exercises every code path (factor tables, year-term, MVP new-supply, change-premium, capacity-increase, lease-rent, temporary-use, excess-GFA, CSV / xlsx I/O, JSON validator, Markdown / CSV / xlsx export). You should see `Test Files  17 passed`, `Tests  287 passed` at the end.

## 3. Run a single demo

The 10 demo scripts live in `package.json` under the `demo:*` keys. The simplest one:

```bash
npm run demo:new-supply
```

prints the Markdown report for `examples/new-supply.sample.json` to stdout and a one-line summary to stderr:

```
[demo] new-supply: totalLandPrice=132000000, items=4, messages=2
```

To write the report to a file instead of stdout, pass `--out`:

```bash
npx tsx src/demo/runner.ts examples/new-supply.sample.json --out /tmp/report.md
```

The CLI exits `0` on success, `2` on validation / parse errors.

## 4. Prepare your own input

### 4.1 JSON

The cleanest way to get started is to copy an existing example and edit it. The five JSON examples under `examples/` cover every supported module:

| File | Module |
|---|---|
| `new-supply.sample.json` | new-supply |
| `change-premium.sample.json` | change-premium |
| `batch.sample.json` | batch (mixed new-supply + change-premium) |
| `excess-gfa.sample.json` | excess-gfa (竣工超面积) |
| `temporary-use.sample.json` | temporary-use |
| `short-term-lease.sample.json` | short-term-lease |
| `lease-rent.sample.json` | lease-rent (重点产业项目) |
| `capacity-increase.sample.json` | capacity-increase (M1/M0/W1/W0) |

Field reference: see `docs/DATA_SCHEMA.md`. The runtime validator (`src/demo/validate.ts`) reports every error in one pass; you won't get whack-a-mole style failures.

### 4.2 CSV

Use `examples/new-supply.template.csv` as the template. The file is a three-section CSV:

```
[PARCEL]
projectName,My Project
landArea,10000
...
[PRICES]
residential,20000
...
[ITEMS]
id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground,...
item-1,厂房,10000,30,不得转让,false,false,...
```

The full field list is in `examples/csv-template.md`.

Run:

```bash
npm run demo:csv-new-supply
```

This writes a wide-form CSV to `examples/new-supply.template.out.csv` and prints a one-line summary to stderr. Currently only new-supply is supported as a CSV input.

### 4.3 xlsx

Use `examples/new-supply.template.xlsx` as the template. It has three sheets named `PARCEL`, `PRICES`, `ITEMS` with the same column layout as the CSV (without the `[SECTION]` header rows).

Run:

```bash
npm run demo:xlsx-new-supply
```

This writes a multi-sheet xlsx to `examples/new-supply.template.out.xlsx`. Sheets: `Items` (wide form), `FactorChains` (long form), `Summary` (totals).

## 5. Reading the Markdown report

Every `demo:*` script outputs a Markdown report with the following sections (where applicable):

- 宗地基础信息
- 市场价格输入
- 建筑面积分项
- 系数匹配结果 (every factor, for every item)
- 分项测算结果
- 宗地总地价 / 应付费用 / 应补缴地价
- 规则校验与人工判断项 (warning / error / info)

For modules with their own special headers (change-premium, batch, excess-gfa, temporary-use, lease-rent, capacity-increase) the report is tailored — see the corresponding `formatXxxResult` function in `src/export/markdown.ts`.

## 6. Programmatic use

Every public function is exported from `src/logic/index.ts` and `src/export/index.ts`. Example:

```ts
import { calculateNewSupplyLandPrice } from "shenzhen-land-price-calculation/logic";
import { formatNewSupplyResult } from "shenzhen-land-price-calculation/export";

const result = calculateNewSupplyLandPrice({ parcel, prices, items });
const md = formatNewSupplyResult(parcel, prices, result);
```

There is no published package yet; the demo runner is the recommended entry point until a release is cut.

## 7. CI / regression

For CI, the canonical gate is:

```bash
npm run build && npm test
```

For end-to-end smoke tests, run all 10 demo scripts in sequence; they should each exit `0` and print a sensible summary.

## 8. Troubleshooting

- **"缺少适用地价类型 X 的市场价格"** — the applicable price for the building type is missing from the `prices` block. Fill in the relevant field (e.g. `industrial` for 厂房).
- **"地上商业必须选择商业楼层"** — 商业 item without `commercialFloor`; pick one of 首层 / 二层 / 三层 / 四层及以上.
- **"政府或政府有关部门作为临时用地主体的，不计收临时用地使用费"** — informational, not an error; the fee is correctly clamped to 0.
- **xlsx file rejected as corrupt** — most likely a version-mismatch with `exceljs`. The shipped sample was produced by `npx tsx scripts/build-xlsx-sample.ts` and is round-trippable; if you regenerate, use the same script to keep the format consistent.
