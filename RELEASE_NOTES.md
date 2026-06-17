# v0.1 — No-WebUI Core Engine MVP

## Overview

v0.1 is a **no-WebUI TypeScript core engine** for Shenzhen land-price calculation. It exposes a pure calculation API, a JSON/CSV/xlsx I/O layer, and CLI demo runners. The React + Vite UI layer is out of scope for this release.

---

## Completed Modules

| Module | Status | Engine function |
|--------|--------|-----------------|
| New-supply land price (普通新供应土地) | ✅ MVP | `calculateNewSupplyLandPrice` |
| Change-premium (变更补缴) | ✅ MVP | `calculateChangePremium` |
| Excess GFA 130% (竣工超面积) | ✅ MVP | `calculateExcessGfaPremium` |
| Temporary-use fee (临时用地使用费) | ✅ MVP | `calculateTemporaryUseFee` |
| Short-term lease (短期租赁) | ✅ MVP | `calculateTemporaryUseFee` |
| Key-industrial annual rent (重点产业项目年租金) | ✅ MVP | `calculateKeyIndustrialLeaseAnnualRent` |
| Capacity increase (产业用地提高容积) | ✅ MVP | `calculateCapacityIncreasePremium` |
| Batch (批量测算) | ✅ MVP | `runBatch` |
| JSON demo runner | ✅ | `src/demo/runner.ts` |
| Markdown export | ✅ | `formatNewSupplyResult` / `formatChangePremiumResult` / `formatExcessGfaResult` / `formatTemporaryUseResult` / `formatLeaseRentResult` / `formatCapacityIncreaseResult` |
| CSV export | ✅ | `formatNewSupplyCsv` / `formatChangePremiumCsv` / `formatBatchCsv` |
| xlsx export | ✅ | `formatItemResultsXlsx` (new-supply only) |
| JSON validation (runtime) | ✅ | `validateDemoFile` |
| CSV input | ✅ | `parseNewSupplyCsv` |
| xlsx input | ✅ | `parseNewSupplyXlsx` |

---

## Supported Input Formats

| Format | File extension | Coverage |
|--------|---------------|----------|
| JSON (demo) | `.json` | All 8 calculation types |
| CSV | `.csv` | new-supply |
| xlsx | `.xlsx` | new-supply (3-sheet: PARCEL / PRICES / ITEMS) |

---

## Supported Output Formats

| Format | Scope |
|--------|-------|
| JSON (engine result) | All types |
| Markdown | All 8 types |
| CSV | new-supply / change-premium / batch |
| xlsx | new-supply |

---

## Demo Commands

```
npm run demo:new-supply        # new-supply JSON → Markdown
npm run demo:change-premium    # change-premium JSON → Markdown
npm run demo:batch             # batch JSON → Markdown + CSV
npm run demo:csv-new-supply    # CSV input → Markdown
npm run demo:xlsx-new-supply    # xlsx input → Markdown
npm run demo:excess-gfa        # excess-gfa JSON → Markdown
npm run demo:temporary-use      # temporary-use JSON → Markdown
npm run demo:short-term-lease   # short-term-lease JSON → Markdown
npm run demo:lease-rent         # lease-rent JSON → Markdown
npm run demo:capacity-increase  # capacity-increase JSON → Markdown
```

---

## Known Exclusions (Out of Scope for v0.1)

- **WebUI** — React + Vite UI layer not implemented.
- **Retained land (留用土地)** — only a warning is emitted; full calculation not implemented.
- **Urban renewal (城市更新)** — only a warning is emitted; full calculation not implemented.
- **Historical special cases (历史遗留特殊情形)** — documented in rules but not implemented.
- **Industrial land direct sale (产业用地直接出售)** — rule documented, no auto-judgment.
- **Registered/mortgage-restricted transfers** — rule documented, no auto-judgment.
- **xlsx output for non-new-supply types** — change-premium / excess-gfa etc. Markdown/JSON only.
- **CSV input for non-new-supply types** — new-supply CSV only.
- **npm package** — not published; consumers import from `src/` directly.

---

## Known Risks

1. **Land prices are user-entered** — the system never synthesises or scrapes market prices.
2. **Project correction factor is hard-coded to 1** — in `src/logic/new-supply.ts`.
3. **Business office fallback** — when `commercial` is absent but `office` is present, office price × commercial-floor factor is used; a runtime `info` note records this.
4. **Excess GFA contract property-condition** — `before.propertyCondition` is taken from user input; no auto-override.
5. **Urban-renewal / retained-land change-premium** — a warning is issued but the base calculation proceeds with standard rules; results should be reviewed manually.
6. **Supporting facilities in key-industrial rent** — correctly excluded from the 3% discount per rules §2/§3.

---

## Coefficient Chain (Per Item)

Each item output always shows all 14 factors (or `1` if not applicable):

1. Applicable price type
2. Market price (元/㎡)
3. Billable GFA (㎡)
4. Building-type correction factor
5. Land-term correction factor
6. Property-condition correction factor
7. Affordable housing correction factor
8. Industry-orientation correction factor
9. Industry-project-type correction factor
10. Above-ground commercial floor correction factor
11. Underground space correction factor
12. Project correction factor
13. Combined factor
14. Item land price

---

## Next Recommended Target

**WebUI prototype research and design.** Before implementing the React + Vite UI layer, research and design the prototype per `docs/UI_FLOW.md`. The core calculation engine is complete and stable; the next highest-value step is providing a user-facing interface for non-CLI users.
