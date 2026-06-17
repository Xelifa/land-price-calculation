// Public re-exports for the MVP factor-table layer.
//
// All consumers should import from `../data/index.js`.

export {
  BUILDING_TYPE_TABLE,
  type BuildingTypeEntry,
} from "./building-type-tables.js";

export {
  AFFORDABLE_HOUSING_TABLE,
  type AffordableHousingEntry,
} from "./affordable-housing-tables.js";

export {
  LAND_TERM_PARAMS,
  type LandTermParams,
} from "./land-term-tables.js";

export { PROPERTY_CONDITION_TABLE } from "./property-condition-tables.js";

export { COMMERCIAL_FLOOR_TABLE } from "./commercial-floor-tables.js";

export { UNDERGROUND_SPACE_TABLE } from "./underground-tables.js";

export {
  INDUSTRY_ORIENTATION_FACTORS,
  INDUSTRY_PROJECT_TYPE_FACTORS,
} from "./industry-tables.js";
