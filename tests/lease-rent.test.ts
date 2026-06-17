// Tests for the key industrial-project lease annual rent
// (重点产业项目租赁用地年租金) per rules/RULES_INDUSTRIAL.md §5.

import { describe, it, expect } from "vitest";

import {
  KEY_INDUSTRIAL_LEASE_ANNUAL_RATIO,
  KEY_INDUSTRIAL_LEASE_TERM_YEARS,
  calculateKeyIndustrialLeaseAnnualRent,
} from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

describe("constants", () => {
  it("KEY_INDUSTRIAL_LEASE_TERM_YEARS is 20", () => {
    expect(KEY_INDUSTRIAL_LEASE_TERM_YEARS).toBe(20);
  });
  it("KEY_INDUSTRIAL_LEASE_ANNUAL_RATIO is 0.03", () => {
    expect(KEY_INDUSTRIAL_LEASE_ANNUAL_RATIO).toBe(0.03);
  });
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const baseParcel: Parcel = {
  projectName: "测试-租赁",
  parcelId: "LEASE-001",
  landArea: 10000,
  supplyMethod: "租赁",
  calculationType: "租赁用地年租金",
  calculationDate: "2026-06-17",
  mainLandUse: "工业",
  projectType: "重点产业项目",
  totalGfa: 20000,
  governmentOwnedGfa: 0,
};

const basePrices: MarketPriceSet = {
  industrial: 3000,
  residential: 20000,
  commercial: 30000,
  office: 10000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const factoryItem = (
  gfa: number,
  id: string,
  extras: Partial<BuildingItem> = {},
): BuildingItem => ({
  id,
  buildingType: "厂房",
  gfa,
  landTermYears: 30, // intentionally different from the 20-year override
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
  ...extras,
});

// ---------------------------------------------------------------------------
// 20-year term override
// ---------------------------------------------------------------------------

describe("20-year term override", () => {
  it("uses 20-year term for the year-term factor even when items specify a different term", () => {
    // 工业 / r=0.044 / n=30, m=20 → K = (1 - 1/1.044^20) / (1 - 1/1.044^30)
    // 10000 × 3000 × K = twentyYearLandPrice
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(10000, "factory-1")],
    });

    // Compute the expected 20-year land price directly.
    const r = 0.044;
    const n = 30;
    const m = 20;
    const K = (1 - 1 / Math.pow(1 + r, m)) / (1 - 1 / Math.pow(1 + r, n));
    const expected = 10000 * 3000 * K;

    expect(result.twentyYearLandPrice).toBeCloseTo(expected, 6);
    expect(result.baseResult.itemResults[0].factorChain.landTermFactor).toBeCloseTo(K, 6);
  });

  it("overrides the per-item landTermYears field transparently", () => {
    // Item declared 50 years; the engine should compute as 20.
    const item = factoryItem(10000, "factory-50yr", { landTermYears: 50 });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    // The 20-year result is smaller than the 50-year result (which
    // would be capped at n=30 ≈ K=1, so 30M). The 20-year result is
    // strictly less than 30M.
    expect(result.twentyYearLandPrice).toBeLessThan(30_000_000);
  });
});

// ---------------------------------------------------------------------------
// 3% annual rent
// ---------------------------------------------------------------------------

describe("annual rent = 20-year land price × 3%", () => {
  it("computes annualRent as exactly 3% of twentyYearLandPrice", () => {
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(10000, "factory-1")],
    });
    expect(result.annualRent).toBeCloseTo(
      result.twentyYearLandPrice * 0.03,
      6,
    );
    expect(result.annualRent).toBe(result.twentyYearLandPrice * 0.03);
  });

  it("emits an info note about the 3% rule", () => {
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(10000, "factory-1")],
    });
    expect(
      result.validationMessages.some(
        (m) =>
          m.level === "info" &&
          m.message.includes("3%") &&
          m.message.includes("20 年期地价"),
      ),
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Industry factors apply automatically (already wired into calculateItem)
// ---------------------------------------------------------------------------

describe("industry factors apply automatically", () => {
  it("applies 0.5 (orientation) × 0.6 (联合申请) for a qualified industry lease item", () => {
    // The finalFactor is the product of all factors including the
    // 20-year term factor K(20yr, 30yr) ≈ 0.796 for 工业 (r=0.044).
    // We assert the *industry* factors individually and the
    // combined industry product, then check the finalFactor matches
    // that product times the year-term factor.
    const item = factoryItem(10000, "lease-q", {
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.baseResult.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(0.6);
    const industryProduct = 0.5 * 0.6;
    const yearTermFactor = r.factorChain.landTermFactor;
    expect(r.factorChain.finalFactor).toBeCloseTo(industryProduct * yearTermFactor, 6);
  });

  it("applies 0.5 (orientation) × 0.7 (单一意向单位)", () => {
    const item = factoryItem(10000, "lease-s", {
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-单一意向单位",
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.baseResult.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(0.7);
    const industryProduct = 0.5 * 0.7;
    const yearTermFactor = r.factorChain.landTermFactor;
    expect(r.factorChain.finalFactor).toBeCloseTo(industryProduct * yearTermFactor, 6);
  });

  it("applies 0.5 × 1.0 for 一般产业项目 (no project-type discount)", () => {
    const item = factoryItem(10000, "lease-gen", {
      isIndustryOriented: true,
      industryProjectType: "一般产业项目",
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.baseResult.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(1);
    const yearTermFactor = r.factorChain.landTermFactor;
    expect(r.factorChain.finalFactor).toBeCloseTo(0.5 * yearTermFactor, 6);
  });
});

// ---------------------------------------------------------------------------
// Supporting commercial exclusion
// ---------------------------------------------------------------------------

describe("supporting commercial excluded from industry discounts", () => {
  it("keeps 配套商业 at factor 1 for both industry factors (no discount)", () => {
    // 商业 / r=0.046 / n=40, m=20 → K ≈ 0.7112 (not 1). Use the
    // observed year-term factor in the assertion.
    const item = factoryItem(1000, "shop-1", {
      buildingType: "商业",
      commercialFloor: "首层商业",
      propertyCondition: "允许分割转让",
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
      isSupportingFacility: true,
      supportingFacilityType: "配套商业",
      landTermYears: 40,
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: { ...basePrices, commercial: 30000, office: 10000 },
      items: [item],
    });
    const r = result.baseResult.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(1);
    expect(r.factorChain.industryProjectTypeFactor).toBe(1);
    // 30000 × 1000 × 1 (首层商业) × K(20yr, 40yr) ≈ 21,325,200
    expect(r.itemLandPrice).toBe(30_000_000 * r.factorChain.landTermFactor);
    // 30M × 3% × K(20yr, 40yr) = annual rent
    expect(result.annualRent).toBeCloseTo(
      30_000_000 * r.factorChain.landTermFactor * 0.03,
      4,
    );
  });

  it("emits a note about 配套商业 being excluded from industry discounts", () => {
    const item = factoryItem(1000, "shop-1", {
      buildingType: "商业",
      commercialFloor: "首层商业",
      propertyCondition: "允许分割转让",
      isSupportingFacility: true,
      supportingFacilityType: "配套商业",
      landTermYears: 40,
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: { ...basePrices, commercial: 30000, office: 10000 },
      items: [item],
    });
    expect(result.note).toBeDefined();
    expect(result.note).toContain("配套商业");
    expect(result.note).toContain("shop-1");
  });

  it("does not emit the supporting-commercial note when no 配套商业 is present", () => {
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(10000, "factory-1")],
    });
    expect(result.note).toBeUndefined();
  });

  it("does not exclude items that are isSupportingFacility but not 配套商业", () => {
    const item = factoryItem(1000, "support-1", {
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
      isSupportingFacility: true,
      supportingFacilityType: "其他配套",
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.baseResult.itemResults[0];
    // Other supporting-facility types DO get the industry discount.
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(0.6);
  });
});

// ---------------------------------------------------------------------------
// Multi-item, parcel-level validation
// ---------------------------------------------------------------------------

describe("multi-item scenarios", () => {
  it("sums multiple items and applies 3% to the total", () => {
    const items = [
      factoryItem(10000, "factory-1"),
      factoryItem(5000, "factory-2", {
        isIndustryOriented: true,
        industryProjectType: "重点产业项目-联合申请",
      }),
    ];
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items,
    });
    // Expected factory-1: 10000 × 3000 × K(20yr, 30yr) ≈ ...
    // Expected factory-2: 5000 × 3000 × 0.3 × K(20yr, 30yr) ≈ ...
    // Just verify the additive relationship and the 3% relation.
    const r1 = result.baseResult.itemResults[0].itemLandPrice;
    const r2 = result.baseResult.itemResults[1].itemLandPrice;
    expect(result.twentyYearLandPrice).toBeCloseTo(r1 + r2, 6);
    expect(result.annualRent).toBeCloseTo((r1 + r2) * 0.03, 6);
  });

  it("preserves the full per-item factor chain in baseResult", () => {
    const item = factoryItem(10000, "factory-1", {
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
    });
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const chain = result.baseResult.itemResults[0].factorChain;
    // All 11 factors + marketPrice + finalFactor should be present.
    expect(chain.buildingTypeFactor).toBeDefined();
    expect(chain.landTermFactor).toBeDefined();
    expect(chain.propertyConditionFactor).toBeDefined();
    expect(chain.affordableHousingFactor).toBeDefined();
    expect(chain.industryOrientationFactor).toBeDefined();
    expect(chain.industryProjectTypeFactor).toBeDefined();
    expect(chain.commercialFloorFactor).toBeDefined();
    expect(chain.undergroundSpaceFactor).toBeDefined();
    expect(chain.projectFactor).toBeDefined();
    expect(chain.finalFactor).toBeDefined();
  });

  it("passes through parcel-level validation messages (info note about 3%)", () => {
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items: [factoryItem(10000, "factory-1")],
    });
    // 3% rule note + parcel-level info note from validateParcel.
    expect(result.validationMessages.length).toBeGreaterThanOrEqual(1);
  });

  it("emits an error when no market price is provided for the used price type", () => {
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: {}, // no industrial price
      items: [factoryItem(10000, "factory-1")],
    });
    expect(
      result.validationMessages.some(
        (m) =>
          m.level === "error" &&
          m.message.includes("缺少适用地价类型 工业 的市场价格"),
      ),
    ).toBe(true);
    expect(result.twentyYearLandPrice).toBe(0);
    expect(result.annualRent).toBe(0);
  });

  it("zero government-owned items produce no annual rent but the rest still counts", () => {
    const items: BuildingItem[] = [
      factoryItem(10000, "factory-1"),
      factoryItem(5000, "gov-1", { isGovernmentOwned: true }),
    ];
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: baseParcel,
      prices: basePrices,
      items,
    });
    const r1 = result.baseResult.itemResults[0].itemLandPrice;
    const r2 = result.baseResult.itemResults[1].itemLandPrice;
    expect(r2).toBe(0);
    expect(result.twentyYearLandPrice).toBeCloseTo(r1, 6);
    expect(result.annualRent).toBeCloseTo(r1 * 0.03, 6);
  });
});