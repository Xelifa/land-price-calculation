// Parcel (宗地) information.
//
// Per docs/DATA_SCHEMA.md §2.

import type {
  ApplicablePriceType,
  CalculationType,
  MainIndustrialLandType,
  ProjectType,
  SupplyMethod,
} from "./enums.js";

export interface Parcel {
  projectName: string;
  parcelId?: string;
  landArea: number;
  supplyMethod: SupplyMethod;
  calculationType: CalculationType;
  calculationDate: string;
  mainLandUse: ApplicablePriceType;
  projectType: ProjectType;
  totalGfa: number;
  governmentOwnedGfa?: number;
  /**
   * Original industrial-land classification. Required only when the
   * parcel contains items flagged with `isCapacityIncrease`; see
   * rules/RULES_INDUSTRIAL.md §4 and the
   * `calculateChangePremiumWithCapacityIncrease` function.
   */
  mainIndustrialLandType?: MainIndustrialLandType;
  remark?: string;
}

export type {
  ApplicablePriceType,
  CalculationType,
  MainIndustrialLandType,
  ProjectType,
  SupplyMethod,
};
