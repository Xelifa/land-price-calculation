// Building-item (建筑面积分项) — the basic calculation unit.
//
// Per docs/DATA_SCHEMA.md §4. Each Parcel holds one or more BuildingItems;
// each item is evaluated against the factor chain independently.

import type { FactorChain } from "./factor-chain.js";
import type {
  AffordableHousingType,
  ApplicablePriceType,
  BuildingType,
  CommercialFloor,
  IndustryProjectType,
  PropertyCondition,
  SupportingFacilityType,
  UndergroundType,
} from "./enums.js";

export interface BuildingItem {
  id: string;
  buildingType: BuildingType;
  applicablePriceType?: ApplicablePriceType;
  gfa: number;
  landTermYears: number;
  propertyCondition: PropertyCondition;
  isGovernmentOwned: boolean;
  isUnderground: boolean;
  undergroundType?: UndergroundType;
  commercialFloor?: CommercialFloor;
  isAffordableHousing?: boolean;
  affordableHousingType?: AffordableHousingType;
  isIndustryOriented?: boolean;
  industryProjectType?: IndustryProjectType;
  isSupportingFacility?: boolean;
  supportingFacilityType?: SupportingFacilityType;
  /**
   * True when this item represents GFA added by an approved capacity
   * increase (容积率提高). When true, the
   * `calculateIndustrialCapacityIncreasePremium` helper applies the
   * M1/M0/W1/W0 scaling table from rules/RULES_INDUSTRIAL.md §4 to
   * the item's per-item base premium.
   */
  isCapacityIncrease?: boolean;
  manualOverrideFactors?: Partial<FactorChain>;
  remark?: string;
}

export type {
  AffordableHousingType,
  ApplicablePriceType,
  BuildingType,
  CommercialFloor,
  IndustryProjectType,
  PropertyCondition,
  SupportingFacilityType,
  UndergroundType,
};
