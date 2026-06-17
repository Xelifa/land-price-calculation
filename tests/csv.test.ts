// Tests for CSV input parsing and CSV export.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseNewSupplyCsv,
  type ParseNewSupplyCsvResult,
} from "../src/demo/csv-input.js";
import { calculateNewSupplyLandPrice } from "../src/logic/index.js";
import {
  formatFactorChainCsv,
  formatItemResultsCsv,
} from "../src/export/csv.js";
import type { CalculationResult } from "../src/types/calculation-result.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";
import type { BuildingItem } from "../src/types/building-item.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

const baseParcel: Parcel = {
  projectName: "示例",
  parcelId: "T-001",
  landArea: 10000,
  supplyMethod: "招拍挂",
  calculationType: "新供应土地",
  calculationDate: "2026-06-17",
  mainLandUse: "工业",
  projectType: "普通项目",
  totalGfa: 25000,
};

const basePrices: MarketPriceSet = {
  industrial: 3000,
  residential: 20000,
  commercial: 30000,
  office: 10000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const baseItem: BuildingItem = {
  id: "factory-1",
  buildingType: "厂房",
  gfa: 20000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
};

const baseResult: CalculationResult = calculateNewSupplyLandPrice({
  parcel: baseParcel,
  prices: basePrices,
  items: [baseItem],
});

// ---------------------------------------------------------------------------
// parseNewSupplyCsv — valid input
// ---------------------------------------------------------------------------

describe("parseNewSupplyCsv — valid input", () => {
  it("parses a minimal CSV with one parcel, prices, item section", () => {
    const csv = [
      "[PARCEL]",
      "projectName,测试",
      "landArea,10000",
      "supplyMethod,招拍挂",
      "calculationType,新供应土地",
      "calculationDate,2026-06-17",
      "mainLandUse,工业",
      "projectType,普通项目",
      "totalGfa,20000",
      "",
      "[PRICES]",
      "industrial,3000",
      "",
      "[ITEMS]",
      "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground",
      "i1,厂房,20000,30,不得转让,false,false",
    ].join("\n");
    const result: ParseNewSupplyCsvResult = parseNewSupplyCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.value).not.toBeNull();
    expect(result.value?.calculationType).toBe("new-supply");
  });

  it("parses a CSV with empty optional cells in [ITEMS]", () => {
    const csv = [
      "[PARCEL]",
      "projectName,测试",
      "landArea,10000",
      "supplyMethod,招拍挂",
      "calculationType,新供应土地",
      "calculationDate,2026-06-17",
      "mainLandUse,工业",
      "projectType,普通项目",
      "totalGfa,20000",
      "[PRICES]",
      "industrial,3000",
      "[ITEMS]",
      "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground,undergroundType,commercialFloor,isAffordableHousing,affordableHousingType",
      "i1,厂房,20000,30,不得转让,false,false,,,false,",
    ].join("\n");
    const result = parseNewSupplyCsv(csv);
    expect(result.errors).toEqual([]);
    expect(result.value).not.toBeNull();
  });

  it("parses a quoted CSV cell containing a comma", () => {
    const csv = [
      "[PARCEL]",
      'projectName,"测试, 含逗号"',
      "landArea,10000",
      "supplyMethod,招拍挂",
      "calculationType,新供应土地",
      "calculationDate,2026-06-17",
      "mainLandUse,工业",
      "projectType,普通项目",
      "totalGfa,20000",
      "[PRICES]",
      "industrial,3000",
      "[ITEMS]",
      "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground",
      "i1,厂房,20000,30,不得转让,false,false",
    ].join("\n");
    const result = parseNewSupplyCsv(csv);
    expect(result.errors).toEqual([]);
    if (result.value) {
      expect(result.value.input.parcel.projectName).toBe("测试, 含逗号");
    }
  });

  it("parses the on-disk examples/new-supply.template.csv", () => {
    const path = resolve(repoRoot, "examples/new-supply.template.csv");
    const raw = readFileSync(path, "utf8");
    const result = parseNewSupplyCsv(raw);
    expect(result.errors).toEqual([]);
    expect(result.value).not.toBeNull();
    if (result.value) {
      expect(result.value.input.items.length).toBe(2);
    }
  });

  it("strips UTF-8 BOM if present", () => {
    const csv = "﻿[PARCEL]\nprojectName,测试\n[PRICES]\n[ITEMS]\n";
    const result = parseNewSupplyCsv(csv);
    // The empty PRICES and ITEMS will produce errors, but BOM must not
    // make the first section header unrecognised.
    expect(result.errors.some((e) => e.field === "[PRICES]")).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// parseNewSupplyCsv — invalid input
// ---------------------------------------------------------------------------

describe("parseNewSupplyCsv — invalid input", () => {
  it("rejects missing [PARCEL] section", () => {
    const result = parseNewSupplyCsv("[PRICES]\nindustrial,3000\n[ITEMS]\n");
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field === "[PARCEL]")).toBe(true);
  });

  it("rejects missing [PRICES] section", () => {
    const result = parseNewSupplyCsv("[PARCEL]\nprojectName,x\n[ITEMS]\n");
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field === "[PRICES]")).toBe(true);
  });

  it("rejects missing [ITEMS] section", () => {
    const result = parseNewSupplyCsv("[PARCEL]\nprojectName,x\n[PRICES]\n");
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field === "[ITEMS]")).toBe(true);
  });

  it("rejects [ITEMS] without a header row", () => {
    const result = parseNewSupplyCsv(
      [
        "[PARCEL]",
        "projectName,测试",
        "landArea,10000",
        "supplyMethod,招拍挂",
        "calculationType,新供应土地",
        "calculationDate,2026-06-17",
        "mainLandUse,工业",
        "projectType,普通项目",
        "totalGfa,20000",
        "[PRICES]",
        "industrial,3000",
        "[ITEMS]",
        // no header, no rows
      ].join("\n"),
    );
    expect(result.value).toBeNull();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("rejects invalid enum value in [PARCEL]", () => {
    const result = parseNewSupplyCsv(
      [
        "[PARCEL]",
        "projectName,测试",
        "landArea,10000",
        "supplyMethod,通过摇号",
        "calculationType,新供应土地",
        "calculationDate,2026-06-17",
        "mainLandUse,工业",
        "projectType,普通项目",
        "totalGfa,20000",
        "[PRICES]",
        "industrial,3000",
        "[ITEMS]",
        "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground",
        "i1,厂房,20000,30,不得转让,false,false",
      ].join("\n"),
    );
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field.includes("supplyMethod"))).toBe(
      true,
    );
  });

  it("rejects non-positive gfa in [ITEMS]", () => {
    const result = parseNewSupplyCsv(
      [
        "[PARCEL]",
        "projectName,测试",
        "landArea,10000",
        "supplyMethod,招拍挂",
        "calculationType,新供应土地",
        "calculationDate,2026-06-17",
        "mainLandUse,工业",
        "projectType,普通项目",
        "totalGfa,20000",
        "[PRICES]",
        "industrial,3000",
        "[ITEMS]",
        "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground",
        "i1,厂房,0,30,不得转让,false,false",
      ].join("\n"),
    );
    expect(result.value).toBeNull();
    expect(
      result.errors.some(
        (e) => e.field.includes("items") && e.field.endsWith("gfa"),
      ),
    ).toBe(true);
  });

  it("rejects missing required boolean in [ITEMS] (isGovernmentOwned)", () => {
    const result = parseNewSupplyCsv(
      [
        "[PARCEL]",
        "projectName,测试",
        "landArea,10000",
        "supplyMethod,招拍挂",
        "calculationType,新供应土地",
        "calculationDate,2026-06-17",
        "mainLandUse,工业",
        "projectType,普通项目",
        "totalGfa,20000",
        "[PRICES]",
        "industrial,3000",
        "[ITEMS]",
        "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground",
        "i1,厂房,20000,30,不得转让,,",
      ].join("\n"),
    );
    expect(result.value).toBeNull();
    expect(
      result.errors.some((e) => e.field.endsWith("isGovernmentOwned")),
    ).toBe(true);
  });

  it("rejects duplicate keys in [PARCEL]", () => {
    const result = parseNewSupplyCsv(
      [
        "[PARCEL]",
        "projectName,测试",
        "landArea,10000",
        "projectName,测试2",
        "supplyMethod,招拍挂",
        "calculationType,新供应土地",
        "calculationDate,2026-06-17",
        "mainLandUse,工业",
        "projectType,普通项目",
        "totalGfa,20000",
        "[PRICES]",
        "industrial,3000",
        "[ITEMS]",
        "id,buildingType,gfa,landTermYears,propertyCondition,isGovernmentOwned,isUnderground",
        "i1,厂房,20000,30,不得转让,false,false",
      ].join("\n"),
    );
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.message.includes("重复定义"))).toBe(
      true,
    );
  });
});

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

describe("formatItemResultsCsv", () => {
  it("emits one header row and one row per item", () => {
    const csv = formatItemResultsCsv(baseResult);
    const lines = csv.trim().split("\n");
    expect(lines.length).toBe(1 + baseResult.itemResults.length);
    expect(lines[0]).toContain("itemId");
    expect(lines[0]).toContain("itemLandPrice");
  });

  it("includes the engine-computed finalFactor and itemLandPrice", () => {
    const csv = formatItemResultsCsv(baseResult);
    const lines = csv.trim().split("\n");
    const dataLine = lines[1];
    // The factory-1 row should have finalFactor=1 and itemLandPrice=60000000.
    expect(dataLine).toContain("factory-1");
    expect(dataLine).toContain("60000000");
    expect(dataLine).toContain(",1,");
  });

  it("quotes cells that contain commas, quotes, or newlines", () => {
    const result: CalculationResult = {
      ...baseResult,
      itemResults: [
        {
          ...baseResult.itemResults[0],
          formulaText: 'has, "quotes" and more',
        },
      ],
    };
    const csv = formatItemResultsCsv(result);
    // Header + 1 data line. The data line should be wrapped in quotes
    // for the formulaText column.
    const dataLine = csv.trim().split("\n")[1];
    expect(dataLine).toContain('"has, ""quotes"" and more"');
  });
});

describe("formatFactorChainCsv", () => {
  it("emits one row per (item, factor) pair", () => {
    const csv = formatFactorChainCsv(baseResult);
    const lines = csv.trim().split("\n");
    // 1 header + 11 factors per item * 1 item = 12 lines
    expect(lines.length).toBe(1 + 11 * baseResult.itemResults.length);
    expect(lines[0]).toBe("itemId,buildingType,factor,value,notes");
  });

  it("lists every factor name from the chain", () => {
    const csv = formatFactorChainCsv(baseResult);
    expect(csv).toContain("marketPrice");
    expect(csv).toContain("buildingTypeFactor");
    expect(csv).toContain("landTermFactor");
    expect(csv).toContain("propertyConditionFactor");
    expect(csv).toContain("affordableHousingFactor");
    expect(csv).toContain("industryOrientationFactor");
    expect(csv).toContain("industryProjectTypeFactor");
    expect(csv).toContain("commercialFloorFactor");
    expect(csv).toContain("undergroundSpaceFactor");
    expect(csv).toContain("projectFactor");
    expect(csv).toContain("finalFactor");
  });
});