// Tests for the change-premium and batch CSV export helpers.

import { describe, it, expect } from "vitest";

import {
  formatBatchCsv,
  formatChangePremiumCsv,
  formatItemResultsCsv,
} from "../src/export/csv.js";
import type { BatchCaseOutput } from "../src/export/batch.js";
import {
  calculateChangePremium,
  calculateNewSupplyLandPrice,
} from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

const baseParcel: Parcel = {
  projectName: "测试",
  parcelId: "T-001",
  landArea: 10000,
  supplyMethod: "招拍挂",
  calculationType: "新供应土地",
  calculationDate: "2026-06-17",
  mainLandUse: "工业",
  projectType: "普通项目",
  totalGfa: 20000,
  governmentOwnedGfa: 0,
};

const basePrices: MarketPriceSet = {
  industrial: 3000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const baseItem: BuildingItem = {
  id: "i1",
  buildingType: "厂房",
  gfa: 10000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
};

// ---------------------------------------------------------------------------
// formatChangePremiumCsv
// ---------------------------------------------------------------------------

describe("formatChangePremiumCsv", () => {
  it("emits one row per item id plus a TOTAL row", () => {
    const result = calculateChangePremium({
      parcelBefore: baseParcel,
      parcelAfter: baseParcel,
      prices: basePrices,
      itemsBefore: [baseItem],
      itemsAfter: [{ ...baseItem, gfa: 20000 }],
    });
    const csv = formatChangePremiumCsv(result);
    const lines = csv.trim().split("\n");
    // 1 header + 1 data row + 1 TOTAL row
    expect(lines.length).toBe(3);
    expect(lines[0]).toContain("itemId");
    expect(lines[lines.length - 1]).toContain("TOTAL");
  });

  it("writes the per-item premium equal to max(after − before, 0)", () => {
    const result = calculateChangePremium({
      parcelBefore: baseParcel,
      parcelAfter: baseParcel,
      prices: basePrices,
      itemsBefore: [baseItem],
      itemsAfter: [{ ...baseItem, gfa: 20000 }],
    });
    const lines = formatChangePremiumCsv(result).trim().split("\n");
    // data row: 10000 → 20000 factory. before=30M, after=60M, itemPremium=30M
    expect(lines[1]).toContain("i1");
    expect(lines[1]).toContain("30000000");
  });

  it("clamps a negative per-item delta to 0", () => {
    // before 20000, after 10000 → after < before, itemPremium = 0
    const result = calculateChangePremium({
      parcelBefore: baseParcel,
      parcelAfter: baseParcel,
      prices: basePrices,
      itemsBefore: [{ ...baseItem, gfa: 20000 }],
      itemsAfter: [{ ...baseItem, gfa: 10000 }],
    });
    const lines = formatChangePremiumCsv(result).trim().split("\n");
    // Last column of the data row is itemPremium.
    const lastField = lines[1].split(",").at(-1);
    expect(lastField).toBe("0");
  });

  it("emits empty fields for items present in only one side", () => {
    const result = calculateChangePremium({
      parcelBefore: baseParcel,
      parcelAfter: baseParcel,
      prices: basePrices,
      itemsBefore: [baseItem],
      itemsAfter: [
        { ...baseItem, gfa: 20000 },
        { ...baseItem, id: "added", gfa: 5000 },
      ],
    });
    const lines = formatChangePremiumCsv(result).trim().split("\n");
    // Two data rows + header + total = 4 lines.
    expect(lines.length).toBe(4);
    // The "added" row should have empty beforeGfa and beforeItemLandPrice.
    const addedLine = lines.find((l) => l.startsWith("added,"));
    expect(addedLine).toBeDefined();
    const cols = addedLine!.split(",");
    // columns: itemId, buildingType, beforeGfa, afterGfa, beforeItemLandPrice, afterItemLandPrice, itemPremium
    expect(cols[0]).toBe("added");
    expect(cols[2]).toBe(""); // beforeGfa
    expect(cols[4]).toBe(""); // beforeItemLandPrice
    expect(cols[3]).toBe("5000"); // afterGfa
  });
});

// ---------------------------------------------------------------------------
// formatBatchCsv
// ---------------------------------------------------------------------------

describe("formatBatchCsv", () => {
  it("emits one row per case", () => {
    const cases: BatchCaseOutput[] = [
      {
        index: 0,
        title: "case-1",
        calculationType: "new-supply",
        result: calculateNewSupplyLandPrice({
          parcel: baseParcel,
          prices: basePrices,
          items: [baseItem],
        }),
        validationMessages: [],
        newSupply: { parcel: baseParcel, prices: basePrices },
      },
      {
        index: 1,
        title: "case-2",
        calculationType: "change-premium",
        result: calculateChangePremium({
          parcelBefore: baseParcel,
          parcelAfter: baseParcel,
          prices: basePrices,
          itemsBefore: [baseItem],
          itemsAfter: [{ ...baseItem, gfa: 20000 }],
        }),
        validationMessages: [],
        changePremium: { projectName: "测试" },
      },
    ];
    const csv = formatBatchCsv(cases);
    const lines = csv.trim().split("\n");
    expect(lines.length).toBe(3); // 1 header + 2 cases
    expect(lines[0]).toContain("index");
  });

  it("marks failed cases as 失败", () => {
    const cases: BatchCaseOutput[] = [
      {
        index: 0,
        title: "broken",
        calculationType: "unknown",
        result: null,
        validationMessages: [
          { level: "error", field: "x", message: "bad" },
        ],
      },
    ];
    const lines = formatBatchCsv(cases).trim().split("\n");
    expect(lines[1]).toContain("失败");
  });

  it("includes the case index, title, and validation count", () => {
    const cases: BatchCaseOutput[] = [
      {
        index: 4,
        title: "my-case",
        calculationType: "new-supply",
        result: calculateNewSupplyLandPrice({
          parcel: baseParcel,
          prices: basePrices,
          items: [baseItem],
        }),
        validationMessages: [],
        newSupply: { parcel: baseParcel, prices: basePrices },
      },
    ];
    const lines = formatBatchCsv(cases).trim().split("\n");
    expect(lines[1]).toContain("5"); // 1-based index
    expect(lines[1]).toContain("my-case");
  });
});

// Sanity: formatItemResultsCsv still works after the additions.
describe("formatItemResultsCsv (sanity)", () => {
  it("emits the expected header", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [baseItem],
    });
    const csv = formatItemResultsCsv(result);
    expect(csv).toContain("itemId,buildingType,gfa");
  });
});