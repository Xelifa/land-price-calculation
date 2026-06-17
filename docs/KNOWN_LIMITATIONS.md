# KNOWN_LIMITATIONS

This document is the authoritative list of what the no-WebUI MVP does **not** do. Any item below is intentional, deferred, or out of scope; the engine surfaces warnings / errors where the omission matters.

## 1. Excluded by project owner

### 1.1 No WebUI

The MVP is a TypeScript core library + CLI runner. There is no React, Vite, or browser layer. The next development target (when re-enabled) is the WebUI; the core engine is already designed to be embeddable.

### 1.2 No retained-land, urban-renewal, historical-issue modules

`RULES_RESERVED_SPECIAL.md` covers three complex modules that are **not fully implemented**:

- **留用土地 (附表9)**: 不得转让 → 可分割转让 triggers a multi-segment, equal-value based calculation. MVP: the engine emits a `warning` on either snapshot of the change-premium flow, then proceeds with the standard change-premium formula. The 附表9 segment-aware logic is not implemented.
- **城市更新 (附表10)**: 拆除重建 / 城中村 / 旧屋村 / 国有已批用地 / 历史用地处置 each have specialized flows with project-type and 比例-area weighting. MVP: the engine emits a `warning` and falls through to the standard flow.
- **历史遗留特殊情形**: 划拨方式供应 / 协议免地价 / 协议供应非商品性质住宅 — MVP does not auto-detect; the rules are surfaced as informational notes in the rules documentation only.

The user (or a future implementation) is expected to handle these modules separately. The engine is honest about this: the warning is the contract.

## 2. Partial implementations within MVP modules

### 2.1 Industry factors excluded for 城市更新 / 留用土地 / 棚户区改造

Per `RULES_INDUSTRIAL.md` §2 rule 3 / §3 rule 2, the industry orientation and project-type factors **do not apply** to these project types. The MVP enforces this by hard-forcing both factors to 1 and emitting a `warning` when the user has set them. This is the right behavior per the rules but means a project that *intends* to apply the industry correction under a different name will see warnings — review the project's actual classification.

### 2.2 Project-level factor hard-coded to 1

`projectFactor` (棚改 / 留用 / 城更 项目修正) is hard-coded to 1 in MVP. There is no UI to override it; users that need this should compute the post-MVP premium by hand or via a custom wrapper.

### 2.3 Excess-GFA "contract property condition" requires user discipline

`RULES_CHANGE_PREMIUM.md` §6 says: "产权条件按合同约定产权条件" — the excess GFA should be priced using the *contract* property condition, not the post-change condition. MVP inherits the standard change-premium flow which uses each side's own `propertyCondition`. Users who need the strict contract-property treatment must put the contract condition on the `parcelBefore` items and any new condition on the `parcelAfter` items; the engine then captures the contract-to-new difference correctly.

## 3. Validation scope (what MVP does NOT block)

The JSON / CSV / xlsx validator (`src/demo/validate.ts`) checks **structural** correctness only (types, ranges, enum membership). The following rule-driven checks are deferred to the engine and surface as `validationMessages` rather than blocking the input:

- 地上商业必须选择 `commercialFloor`
- `isAffordableHousing` 必须配 `affordableHousingType`
- `governmentOwnedGfa` 不应超过 `totalGfa`
- 项目总建筑面积变化是否合理

These are all surfaced with field paths and level=`error` in the engine's `validationMessages` so the UI can highlight them, but the input is *not* rejected.

## 4. Input-format gaps

| Format | Coverage |
|---|---|
| JSON | All 8 top-level kinds (`new-supply` / `change-premium` / `excess-gfa` / `temporary-use` / `short-term-lease` / `lease-rent` / `capacity-increase` / `batch`) |
| CSV | new-supply only |
| xlsx | new-supply only |
| Markdown export | All 8 kinds |
| CSV export | new-supply, change-premium, batch (wide + long) |
| xlsx export | new-supply only |

The CSV / xlsx input / output layers for the other 5 kinds is the natural next round of work — all the underlying engine functions exist and the data shapes are defined.

## 5. Library packaging

The project is **not yet published as an npm package**. Consumers should:

- Either consume the engine via the CLI (`tsx src/demo/runner.ts <input>`)
- Or import directly from the source tree (e.g. `src/logic/index.ts`) until a release is cut

## 6. UI export (visual) gaps

The Markdown report covers all 7 sections from `docs/UI_FLOW.md` §9 for new-supply. For the other modules the report is tailored (e.g. 差额 / 应补缴地价 for change-premium) and does not yet include every section that a UI would want (e.g. a per-building-item sub-table for capacity-increase is implicit in the scaling table). A future WebUI pass should fill in these gaps from the same engine output.

## 7. Multi-user / collaboration

Not in scope. There is no auth, no persistence, no concurrent-edit handling. The tool is a local CLI / library intended to be embedded in a larger system.

## 8. Performance

Not benchmarked. The engine is pure-TypeScript and runs in well under a second for any single-case demo. For batch sizes above ~10⁴ cases the engine has not been profiled; if performance becomes a concern the obvious first targets are:
- `validateParcel` is called per item via `MessageSink.toArray()` which copies the array — could be optimised with a pooled sink.
- `formatItemResultsCsv` joins lines on `\n` and quotes per cell — fine for hundreds of rows; for tens of thousands consider streaming.

## 9. Locale

All user-facing strings (field labels, error messages, report sections) are in Simplified Chinese. There is no i18n layer; the strings live in source code directly. Adding English is a search-and-replace effort, not an architectural change.

## 10. Known engine corner cases

- The 商业办公价格兜底 (commercial floor office-price floor) emits a `warning` if the office price is missing; this is intentional (the engine still produces a price but the audit trail is incomplete).
- The 配售型保障性住房 factor returns 1 with an `error` instead of an `info` — this is the rule saying "do not auto-calculate".
- The 临时用地 `note` field is non-null only when the user is a government body, to surface the exemption explicitly.
