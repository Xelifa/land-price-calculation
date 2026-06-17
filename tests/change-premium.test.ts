// Tests for the change-premium (变更补缴) calculation.
//
// Each `describe` block corresponds to a section of tests/TEST_CASES_CHANGE.md.

import { describe, it, expect } from "vitest";

import { calculateChangePremium } from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

function baseParcel(overrides: Partial<Parcel> = {}): Parcel {
  return {
    projectName: "测试宗地",
    parcelId: "T-001",
    landArea: 10000,
    supplyMethod: "招拍挂",
    calculationType: "变更补缴",
    calculationDate: "2026-06-17",
    mainLandUse: "工业",
    projectType: "普通项目",
    totalGfa: 50000,
    governmentOwnedGfa: 0,
    ...overrides,
  };
}

const basePrices: MarketPriceSet = {
  industrial: 3000,
  residential: 20000,
  office: 10000,
  commercial: 30000,
  priceSource: "测试数据",
  priceDate: "2026-06-17",
};

function factoryItem(gfa: number, id: string): BuildingItem {
  return {
    id,
    buildingType: "厂房",
    gfa,
    landTermYears: 30,
    propertyCondition: "不得转让",
    isGovernmentOwned: false,
    isUnderground: false,
  };
}

describe("Test case 1: 正差额补缴", () => {
  const parcel = baseParcel();
  const itemsBefore: BuildingItem[] = [factoryItem(10000, "b1")];
  const itemsAfter: BuildingItem[] = [factoryItem(20000, "a1")];

  const result = calculateChangePremium({
    parcelBefore: parcel,
    parcelAfter: parcel,
    prices: basePrices,
    itemsBefore,
    itemsAfter,
  });

  it("变更前地价 30,000,000", () => {
    expect(result.beforeResult.totalLandPrice).toBe(30_000_000);
  });
  it("变更后地价 60,000,000", () => {
    expect(result.afterResult.totalLandPrice).toBe(60_000_000);
  });
  it("差额 30,000,000", () => {
    expect(result.difference).toBe(30_000_000);
  });
  it("应补缴地价 30,000,000", () => {
    expect(result.premium).toBe(30_000_000);
  });
  it("无负差额 note", () => {
    expect(result.note).toBeUndefined();
  });
});

describe("Test case 2: 负差额补缴", () => {
  // 10000 → 5000 sqm drop: before 30M, after 15M, diff = -15M.
  // (The spec example uses 60M/30M; we just need a negative delta.)
  const parcel = baseParcel();
  const itemsBefore: BuildingItem[] = [factoryItem(20000, "b1")];
  const itemsAfter: BuildingItem[] = [factoryItem(10000, "a1")];

  const result = calculateChangePremium({
    parcelBefore: parcel,
    parcelAfter: parcel,
    prices: basePrices,
    itemsBefore,
    itemsAfter,
  });

  it("差额为负", () => {
    expect(result.difference).toBeLessThan(0);
  });
  it("应补缴地价 = 0", () => {
    expect(result.premium).toBe(0);
  });
  it("输出提示：差额为负，不再计收地价。", () => {
    expect(result.note).toBe("差额为负，不再计收地价。");
  });
  it("变更前地价为正、变更后地价为正（仍然可读）", () => {
    expect(result.beforeResult.totalLandPrice).toBe(60_000_000);
    expect(result.afterResult.totalLandPrice).toBe(30_000_000);
  });
});

describe("Test case 3: 变更前后都要有系数链", () => {
  const parcelBefore = baseParcel({ mainLandUse: "住宅" });
  const parcelAfter = baseParcel({ mainLandUse: "办公" });

  const itemsBefore: BuildingItem[] = [
    {
      id: "rb1",
      buildingType: "住宅",
      gfa: 10000,
      landTermYears: 70,
      propertyCondition: "允许分割转让",
      isGovernmentOwned: false,
      isUnderground: false,
    },
  ];
  const itemsAfter: BuildingItem[] = [
    {
      id: "oa1",
      buildingType: "办公",
      gfa: 10000,
      landTermYears: 40,
      propertyCondition: "允许分割转让",
      isGovernmentOwned: false,
      isUnderground: false,
    },
  ];

  const result = calculateChangePremium({
    parcelBefore,
    parcelAfter,
    prices: basePrices,
    itemsBefore,
    itemsAfter,
  });

  it("变更前结果有完整系数链", () => {
    const chain = result.beforeResult.itemResults[0].factorChain;
    expect(chain.buildingTypeFactor).toBe(1);
    expect(chain.landTermFactor).toBeCloseTo(1, 6);
    expect(chain.propertyConditionFactor).toBe(1);
    expect(chain.commercialFloorFactor).toBe(1);
    expect(chain.undergroundSpaceFactor).toBe(1);
    expect(chain.finalFactor).toBeCloseTo(1, 6);
  });

  it("变更后结果有完整系数链", () => {
    const chain = result.afterResult.itemResults[0].factorChain;
    expect(chain.buildingTypeFactor).toBe(1);
    expect(chain.landTermFactor).toBeCloseTo(1, 6);
    expect(chain.propertyConditionFactor).toBe(1);
    expect(chain.commercialFloorFactor).toBe(1);
    expect(chain.undergroundSpaceFactor).toBe(1);
    expect(chain.finalFactor).toBeCloseTo(1, 6);
  });

  it("结果包含分项结果，不只展示差额", () => {
    expect(result.beforeResult.itemResults.length).toBe(1);
    expect(result.afterResult.itemResults.length).toBe(1);
  });

  it("保留完整 itemResults，UI 可同时读取差额与系数链", () => {
    expect(result.difference).toBeDefined();
    expect(result.beforeResult.itemResults[0].formulaText).toBeTruthy();
    expect(result.afterResult.itemResults[0].formulaText).toBeTruthy();
  });
});

describe("Test case 4: 涉及留用土地", () => {
  const parcel = baseParcel({ projectType: "留用土地" });
  const itemsBefore: BuildingItem[] = [factoryItem(10000, "b1")];
  const itemsAfter: BuildingItem[] = [factoryItem(20000, "a1")];

  const result = calculateChangePremium({
    parcelBefore: parcel,
    parcelAfter: parcel,
    prices: basePrices,
    itemsBefore,
    itemsAfter,
  });

  it("变更前结果输出留用土地 warning", () => {
    const w = result.beforeResult.validationMessages.find(
      (m) => m.level === "warning" && m.field === "projectType",
    );
    expect(w).toBeDefined();
    expect(w?.message).toContain("留用土地");
  });
  it("变更后结果输出留用土地 warning", () => {
    const w = result.afterResult.validationMessages.find(
      (m) => m.level === "warning" && m.field === "projectType",
    );
    expect(w).toBeDefined();
    expect(w?.message).toContain("留用土地");
  });
  it("不得伪完整计算：结果页仍返回差额与地价，但 UI 应展示 warning", () => {
    expect(result.difference).toBe(30_000_000);
    expect(result.premium).toBe(30_000_000);
  });
});

describe("Test case 5: 涉及城市更新工业楼宇产权变更", () => {
  const parcel = baseParcel({ projectType: "城市更新" });
  const itemsBefore: BuildingItem[] = [factoryItem(10000, "b1")];
  const itemsAfter: BuildingItem[] = [factoryItem(20000, "a1")];

  const result = calculateChangePremium({
    parcelBefore: parcel,
    parcelAfter: parcel,
    prices: basePrices,
    itemsBefore,
    itemsAfter,
  });

  it("变更前结果输出城市更新 warning", () => {
    const w = result.beforeResult.validationMessages.find(
      (m) => m.level === "warning" && m.field === "projectType",
    );
    expect(w).toBeDefined();
    expect(w?.message).toContain("城市更新");
  });
  it("变更后结果输出城市更新 warning", () => {
    const w = result.afterResult.validationMessages.find(
      (m) => m.level === "warning" && m.field === "projectType",
    );
    expect(w).toBeDefined();
    expect(w?.message).toContain("城市更新");
  });
  it("不得伪完整计算", () => {
    // Numeric results are still produced from the shared MVP path; the
    // contract is "warn, do not silently override".
    expect(result.difference).toBe(30_000_000);
    expect(result.premium).toBe(30_000_000);
    expect(result.note).toBeUndefined();
  });
});
