# 深圳市地价测算可视化工具 — Core Engine

> **No-WebUI MVP**: this is a TypeScript core library + CLI runner. It is runnable end-to-end from JSON / CSV / xlsx but does not include a graphical UI.

This project implements the factor-table driven land-price calculation flow described in the Shenzhen land-price rules. It targets城市规划 / 土地测算 / 产业空间研究 / 城市更新 / 留用土地 users who need a transparent, auditable calculation engine with full factor-chain visibility.

## Quick start

```bash
npm install
npm run build
npm test

# Pick any of the 10 demos:
npm run demo:new-supply
npm run demo:change-premium
npm run demo:batch
npm run demo:excess-gfa
npm run demo:temporary-use
npm run demo:short-term-lease
npm run demo:lease-rent
npm run demo:capacity-increase
npm run demo:csv-new-supply     # CSV → engine → CSV
npm run demo:xlsx-new-supply    # xlsx → engine → xlsx
```

## What the tool does

The tool computes land price (地价) per `RULES_CORE.md` and the per-module rules, with full factor-chain visibility. The core equation for new-supply land is:

```
宗地地价 = ∑ (土地市场价格 × 对应建筑面积 × 基础修正系数 × 项目修正系数)
```

Every item carries an explicit 14-entry factor chain (see [DATA_SCHEMA.md](docs/DATA_SCHEMA.md)) so the user can audit each adjustment.

## Supported modules

See [MODULE_MATRIX.md](docs/MODULE_MATRIX.md) for the full status table. In short:

| Module | Status |
|---|---|
| 新供应土地测算 | ✓ MVP |
| 变更补缴 | ✓ MVP |
| 竣工超面积（130%） | ✓ MVP |
| 临时用地使用费 | ✓ MVP |
| 短期租赁 | ✓ MVP |
| 重点产业项目租赁年租金（20 年期 × 3%） | ✓ MVP |
| 产业用地提高容积（M1/M0/W1/W0） | ✓ MVP |
| 产业发展导向 / 产业项目类型系数 | ✓ MVP |
| 批量测算 | ✓ MVP |
| CSV / xlsx 输入与输出 | ✓ MVP |
| 留用土地 / 城市更新 / 历史遗留 | △ 仅 warning，不完整测算 |
| WebUI | ✗ 不在 MVP 范围 |

## Input & output formats

- **JSON** — primary input; structure documented in [DATA_SCHEMA.md](docs/DATA_SCHEMA.md) and per-demos in `examples/*.sample.json`.
- **CSV** — new-supply only, template at `examples/csv-template.md` and `examples/new-supply.template.csv`.
- **xlsx** — new-supply only, three sheets (PARCEL / PRICES / ITEMS) per the same template.
- **Markdown** — primary output (printed to stdout by every `demo:*` script; pass `--out <file>` to write to a file).
- **CSV / xlsx export** — for new-supply, the runner writes a CSV / xlsx report alongside the Markdown output.

For end-to-end usage walkthroughs see [USAGE_GUIDE.md](docs/USAGE_GUIDE.md).

## WebUI (v0.2 MVP)

A minimal React + Vite + Ant Design file-based UI is also available. The WebUI
loads `.json` / `.csv` / `.xlsx` files in the browser, runs the same core
engine, and shows results + Markdown / CSV / xlsx downloads.

```bash
npm install
npm run dev:web        # opens http://localhost:5173/
npm run build:web      # production build → dist-web/
```

See [WEBUI_USAGE.md](docs/WEBUI_USAGE.md) for the full walkthrough: uploading
files, testing the four sample files, reading result tabs, and downloading
outputs. The CLI runners and the WebUI share the same core engine — no
calculation rules are duplicated.

## Project layout (low-token workflow)

Per `PROJECT_INDEX.md`, each development round reads at most:

1. `CLAUDE.md`
2. `PROJECT_INDEX.md`
3. `CURRENT_STATE.md`
4. `ACTIVE_TASK.md`

…and only the additional files mapped by `PROJECT_INDEX.md` for the current task type. This keeps every round's context small.

## Known limitations

See [KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) for the full list. In short:

- No WebUI (CLI only).
- 留用土地 / 城市更新 / 历史遗留 modules are not fully implemented; the engine surfaces `warning` messages and the underlying standard change-premium / new-supply flow, but does not apply the 附表 9 / 附表 10 segment-aware rules.
- A handful of rule-driven checks (e.g. `governmentOwnedGfa > totalGfa`) are emitted by the engine as `validationMessages` rather than hard-failing the input.
- See the linked doc for the complete list.

## Demo commands

| Script | What it does | Example output |
|---|---|---|
| `npm run demo:new-supply` | Run a new-supply calculation from `examples/new-supply.sample.json` | Markdown report on stdout |
| `npm run demo:change-premium` | Run a change-premium (变更前 / 变更后) | Markdown report |
| `npm run demo:batch` | Run 3 mixed cases (new-supply + change-premium) | Combined Markdown |
| `npm run demo:excess-gfa` | Run 竣工超面积 130% on a 20k→26k ㎡ case | Markdown report |
| `npm run demo:temporary-use` | Compute 临时用地使用费 for a 3-year 普通 user | Markdown report |
| `npm run demo:short-term-lease` | Compute 短期租赁 for a 5-year 普通 user | Markdown report |
| `npm run demo:lease-rent` | Compute 重点产业项目 年租金 (20 年期 × 3%) | Markdown report |
| `npm run demo:capacity-increase` | Compute M0 产业用地提高容积 with 配套商业 + 辅助 | Markdown report |
| `npm run demo:csv-new-supply` | Read CSV → engine → CSV (writes `examples/new-supply.template.out.csv`) | CSV file |
| `npm run demo:xlsx-new-supply` | Read xlsx → engine → xlsx (writes `examples/new-supply.template.out.xlsx`) | xlsx file |

Every demo prints a one-line summary to stderr; the full report goes to stdout (or to `--out <path>` if provided).

## Development

```bash
npm run dev       # tsx watch on src/index.ts (just the startup banner)
npm run test      # vitest run
npm run test:watch
npm run build     # tsc -p tsconfig.json
```

The repo is structured for low-token iteration — see `PROJECT_INDEX.md`.

## Repository layout

```
src/
  types/      # domain types (Parcel, BuildingItem, FactorChain, …)
  data/       # factor tables (建筑类型, 产权, 年期, 楼层, 地下, 产业)
  logic/      # pure calculation functions + message-sink
  export/     # Markdown / CSV / xlsx export helpers
  demo/       # JSON / CSV / xlsx input parsers, validator, CLI runner

tests/         # vitest unit + integration tests
docs/          # DATA_SCHEMA, USAGE_GUIDE, MODULE_MATRIX, KNOWN_LIMITATIONS
examples/      # ready-to-run sample JSON / CSV / xlsx
rules/         # split-out rule files (CORE, FACTOR_TABLES_MVP, CHANGE_PREMIUM, INDUSTRIAL, RESERVED_SPECIAL)
logic/         # human-readable calculation pseudocode
```

## License & status

This is the **internal MVP** (no WebUI). The current pass is feature-complete for the modules listed above; the next development target (per the project owner) is the WebUI layer.
