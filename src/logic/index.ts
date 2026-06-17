// Public re-exports for the calculation logic layer.

export { MessageSink } from "./message-sink.js";

export {
  applyCommercialOfficePriceFloor,
  calculateLandTermFactor,
  getAffordableHousingFactor,
  getApplicablePriceType,
  getBuildingTypeFactor,
  getCommercialFloorFactor,
  getIndustryOrientationFactor,
  getIndustryProjectTypeFactor,
  getMarketPrice,
  getPropertyConditionFactor,
  getUndergroundSpaceFactor,
} from "./factor-helpers.js";

export {
  calculateItem,
  type ItemCalculationInput,
} from "./item-calculator.js";

export { validateParcel } from "./validation.js";

export {
  calculateNewSupplyLandPrice,
  type CalculateNewSupplyInput,
} from "./new-supply.js";

export {
  calculateChangePremium,
  RETAINED_LAND_PROJECT_TYPES,
  URBAN_RENEWAL_PROJECT_TYPES,
} from "./change-premium.js";

export {
  calculateChangePremiumWithCapacityIncrease,
  calculateIndustrialCapacityIncreasePremium,
} from "./capacity-increase.js";

export { calculateKeyIndustrialLeaseAnnualRent } from "./lease-rent.js";

export {
  KEY_INDUSTRIAL_LEASE_ANNUAL_RATIO,
  KEY_INDUSTRIAL_LEASE_TERM_YEARS,
} from "../types/lease-rent.js";

export {
  calculateTemporaryUseFee,
  type TemporaryUseFeeInput,
  type TemporaryUseFeeResult,
  type TemporaryUserType,
} from "./temporary-use.js";

export {
  calculateExcessGfaPremium,
  EXCESS_GFA_RATIO,
  type ExcessGfaInput,
  type ExcessGfaResult,
} from "./excess-gfa.js";
