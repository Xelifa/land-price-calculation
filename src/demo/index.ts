// Public re-exports for the demo runner layer.

export {
  loadDemoFile,
  parseDemoJson,
  DemoInputError,
  type DemoCalculationType,
  type DemoFile,
  type DemoNewSupplyFile,
  type DemoChangePremiumFile,
  type DemoExcessGfaFile,
  type DemoTemporaryUseFile,
  type DemoLeaseRentFile,
  type DemoCapacityIncreaseFile,
  type DemoBatchFile,
  type DemoBatchItem,
} from "./input.js";

export {
  validateDemoFile,
  type ValidateResult,
  type BatchItemResult,
  type BatchValidateResult,
} from "./validate.js";

export {
  parseNewSupplyCsv,
  type ParseNewSupplyCsvResult,
} from "./csv-input.js";

export { runDemo } from "./runner.js";

export {
  parseNewSupplyXlsx,
  type ParseNewSupplyXlsxResult,
} from "./xlsx-input.js";

export {
  calculateExcessGfaPremium,
  calculateKeyIndustrialLeaseAnnualRent,
  calculateTemporaryUseFee,
  calculateChangePremiumWithCapacityIncrease,
} from "../logic/index.js";