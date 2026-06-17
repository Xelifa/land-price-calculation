// Change-premium (变更补缴) input and result types.
//
// Per logic/CALCULATION_CHANGE_PREMIUM.md §3. The result preserves the
// full per-parcel CalculationResult for both before and after states so
// the UI can display the complete factor chains — not just the delta.

import type { CalculationResult } from "./calculation-result.js";
import type { BuildingItem } from "./building-item.js";
import type { MarketPriceSet } from "./market-price.js";
import type { Parcel } from "./parcel.js";

export interface ChangePremiumInput {
  readonly parcelBefore: Parcel;
  readonly parcelAfter: Parcel;
  readonly prices: MarketPriceSet;
  readonly itemsBefore: BuildingItem[];
  readonly itemsAfter: BuildingItem[];
}

export interface ChangePremiumResult {
  readonly beforeResult: CalculationResult;
  readonly afterResult: CalculationResult;
  /** afterResult.totalLandPrice − beforeResult.totalLandPrice. May be negative. */
  readonly difference: number;
  /** max(difference, 0). */
  readonly premium: number;
  /** Note shown to the user when the difference is negative. */
  readonly note?: string;
}
