// Tests for the temporary-use fee and short-term lease module
// (RULES_INDUSTRIAL.md §5 last paragraph + §6).

import { describe, it, expect } from "vitest";

import { calculateTemporaryUseFee } from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

const baseParcel: Parcel = {
  projectName: "测试-临时用地",
  parcelId: "TEMP-001",
  landArea: 1000,
  supplyMethod: "其他",
  calculationType: "临时用地使用费",
  calculationDate: "2026-06-17",
  mainLandUse: "工业",
  projectType: "普通项目",
  totalGfa: 5000,
  governmentOwnedGfa: 0,
};

const basePrices: MarketPriceSet = {
  industrial: 3000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const factoryItem = (gfa: number, id: string, extras: Partial<BuildingItem> = {}): BuildingItem => ({
  id,
  buildingType: "厂房",
  gfa,
  // intentionally different from the 5-year override we'll pass
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
  ...extras,
});

// ---------------------------------------------------------------------------
// Basic flow
// ---------------------------------------------------------------------------

describe("calculateTemporaryUseFee — basic flow", () => {
  it("uses the supplied landTermYears to compute the year-term factor", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "普通",
    });
    // 工业 r=0.044, n=30, m=5 → K = (1 - 1/1.044^5) / (1 - 1/1.044^30)
    const r = 0.044;
    const n = 30;
    const m = 5;
    const K = (1 - 1 / Math.pow(1 + r, m)) / (1 - 1 / Math.pow(1 + r, n));
    // 5000 × 3000 × K
    expect(result.baseResult.itemResults[0].factorChain.landTermFactor).toBeCloseTo(K, 6);
    expect(result.totalFee).toBeCloseTo(5000 * 3000 * K, 4);
  });

  it("returns the same result shape as new-supply (full factor chain)", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "普通",
    });
    const chain = result.baseResult.itemResults[0].factorChain;
    expect(chain.buildingTypeFactor).toBe(1);
    expect(chain.industryOrientationFactor).toBe(1);
    expect(chain.industryProjectTypeFactor).toBe(1);
    expect(chain.commercialFloorFactor).toBe(1);
    expect(chain.undergroundSpaceFactor).toBe(1);
    expect(chain.projectFactor).toBe(1);
  });

  it("overrides the per-item landTermYears field transparently", () => {
    const item = factoryItem(5000, "factory-50yr", { landTermYears: 50 });
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
      landTermYears: 5,
      temporaryUserType: "普通",
    });
    // The 5-year result is much smaller than a 30-year (or capped 50-year) result.
    expect(result.totalFee).toBeLessThan(5000 * 3000 * 0.5);
  });
});

// ---------------------------------------------------------------------------
// Government exemption (RULES_INDUSTRIAL.md §6 last sentence)
// ---------------------------------------------------------------------------

describe("government user exemption", () => {
  it("returns totalFee = 0 when temporaryUserType is government", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "政府或政府有关部门",
    });
    expect(result.totalFee).toBe(0);
  });

  it("emits a note about the government exemption", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "政府或政府有关部门",
    });
    expect(result.note).toBeDefined();
    expect(result.note).toContain("政府或政府有关部门");
    expect(result.note).toContain("不计收");
  });

  it("still computes the baseResult so factor chains remain inspectable", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "政府或政府有关部门",
    });
    expect(result.baseResult.totalLandPrice).toBeGreaterThan(0);
    // But the payable fee is 0.
    expect(result.totalFee).toBe(0);
  });

  it("does not emit the exemption note for 普通 users", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "普通",
    });
    expect(result.note).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// Short-term lease (the §5 last paragraph case)
// ---------------------------------------------------------------------------

describe("short-term lease (RULES_INDUSTRIAL.md §5 last paragraph)", () => {
  it("computes the price for a short-term (e.g. 3 year) lease using only the year-term factor", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 3,
      temporaryUserType: "普通",
    });
    const r = 0.044;
    const n = 30;
    const m = 3;
    const K = (1 - 1 / Math.pow(1 + r, m)) / (1 - 1 / Math.pow(1 + r, n));
    expect(result.totalFee).toBeCloseTo(5000 * 3000 * K, 4);
  });

  it("supports multiple items with summed fees", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: basePrices,
      items: [
        factoryItem(2000, "a"),
        factoryItem(3000, "b"),
      ],
      landTermYears: 5,
      temporaryUserType: "普通",
    });
    const r1 = result.baseResult.itemResults[0].itemLandPrice;
    const r2 = result.baseResult.itemResults[1].itemLandPrice;
    expect(result.totalFee).toBeCloseTo(r1 + r2, 4);
  });
});

// ---------------------------------------------------------------------------
// Missing market price
// ---------------------------------------------------------------------------

describe("missing market price", () => {
  it("emits an error when no industrial price is supplied", () => {
    const result = calculateTemporaryUseFee({
      parcel: baseParcel,
      prices: {},
      items: [factoryItem(5000, "factory-1")],
      landTermYears: 5,
      temporaryUserType: "普通",
    });
    expect(
      result.validationMessages.some(
        (m) =>
          m.level === "error" &&
          m.message.includes("缺少适用地价类型 工业 的市场价格"),
      ),
    ).toBe(true);
    expect(result.totalFee).toBe(0);
  });
});