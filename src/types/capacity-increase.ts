// Industrial capacity-increase premium (产业用地提高容积) input / result.
//
// Per rules/RULES_INDUSTRIAL.md §4 and logic/CALCULATION_INDUSTRIAL.md
// §4, when an industrial parcel increases its plot-ratio, the added
// GFA triggers a premium that depends on the parcel's main industrial
// land type and the item's supporting-facility classification.
//
// This module is a thin wrapper around the standard change-premium
// flow: it computes the §2.1 "after" / "before" delta first, then
// scales the per-item "after" premium for any item flagged with
// `isCapacityIncrease` according to the M1/M0/W1/W0 table. Items
// without the flag are unaffected (no scaling).

import type {
  ChangePremiumInput,
  ChangePremiumResult,
} from "./change-premium.js";
import type { CalculationResult } from "./calculation-result.js";
import type { BuildingItem } from "./building-item.js";
import type { ValidationMessage } from "./validation.js";

/**
 * Per-item result for the capacity-increase layer. `basePremium` is
 * the item's contribution to the underlying change-premium premium
 * (afterResult.itemLandPrice − beforeResult.itemLandPrice for that
 * item, clamped to ≥ 0); `adjustedPremium` is the post-scaling value.
 */
export interface CapacityIncreaseItemResult {
  readonly itemId: string;
  readonly basePremium: number;
  readonly adjustedPremium: number;
  /** True when the item was actually scaled (i.e. has `isCapacityIncrease`). */
  readonly scaled: boolean;
  /** Supporting-facility classification that drove the scaling decision. */
  readonly supportingFacilityType: string | undefined;
  readonly validationMessages: ValidationMessage[];
}

export interface IndustrialCapacityIncreaseResult {
  /** Standard change-premium result computed for the same input. */
  readonly base: ChangePremiumResult;
  /** Sum of adjusted premiums across capacity-increase items (≥ 0). */
  readonly capacityIncreasePremium: number;
  /** Per-item breakdown for the capacity-increase items. */
  readonly itemResults: CapacityIncreaseItemResult[];
  /** Note shown when the underlying change-premium diff is negative. */
  readonly note?: string;
}

/**
 * Inputs for the capacity-increase wrapper. Identical to
 * `ChangePremiumInput`; kept as a separate type so future fields
 * (e.g. project-specific overrides) can be added without breaking
 * existing callers.
 */
export type IndustrialCapacityIncreaseInput = ChangePremiumInput;