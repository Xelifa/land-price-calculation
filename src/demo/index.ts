// Public re-exports for the demo runner layer.

export {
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

// Node-only file loader: NOT re-exported from the top-level barrel
// to keep browser bundles free of `node:fs`. Node consumers should
// import directly from `./load-node.js`.
export { loadDemoFile } from "./load-node.js";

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