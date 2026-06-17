// Calculation result types.
//
// Per docs/DATA_SCHEMA.md §7. CalculationResult is the final return shape
// of the new-supply land price calculation; ItemCalculationResult is the
// per-building-item breakdown.

import type { FactorChain } from "./factor-chain.js";
import type { ApplicablePriceType, BuildingType } from "./enums.js";
import type { ValidationMessage } from "./validation.js";

export interface ItemCalculationResult {
  itemId: string;
  buildingType: BuildingType;
  gfa: number;
  chargeableGfa: number;
  applicablePriceType: ApplicablePriceType;
  marketPrice: number;
  factorChain: FactorChain;
  itemLandPrice: number;
  floorLandPrice: number;
  formulaText: string;
}

export interface CalculationResult {
  itemResults: ItemCalculationResult[];
  totalLandPrice: number;
  totalChargeableGfa: number;
  averageFloorLandPrice: number;
  validationMessages: ValidationMessage[];
  reportMarkdown?: string;
}
