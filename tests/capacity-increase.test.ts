// Tests for the industrial capacity-increase premium
// (产业用地提高容积) per rules/RULES_INDUSTRIAL.md §4.

import { describe, it, expect } from "vitest";

import {
  calculateChangePremiumWithCapacityIncrease,
  calculateIndustrialCapacityIncreasePremium,
  MessageSink,
} from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MainIndustrialLandType } from "../src/types/enums.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

// ---------------------------------------------------------------------------
// Pure scaling helper
// ---------------------------------------------------------------------------

const itemWith = (supportingFacilityType?: string): BuildingItem => ({
  id: "x",
  buildingType: "厂房",
  gfa: 1000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
  isSupportingFacility: supportingFacilityType !== undefined,
  supportingFacilityType,
  isCapacityIncrease: true,
});

describe("calculateIndustrialCapacityIncreasePremium — M1 / M0", () => {
  const types: MainIndustrialLandType[] = ["M1", "M0"];
  for (const mainType of types) {
    it(`${mainType} + 工业厂房 → 0`, () => {
      const sink = new MessageSink();
      const item = { ...itemWith("工业厂房") };
      const scaled = calculateIndustrialCapacityIncreasePremium(
        item,
        1_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(0);
      // An info message should be emitted.
      expect(sink.toArray().some((m) => m.level === "info")).toBe(true);
    });

    it(`${mainType} + 相应辅助设施 → 0`, () => {
      const sink = new MessageSink();
      const scaled = calculateIndustrialCapacityIncreasePremium(
        itemWith("相应辅助设施"),
        1_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(0);
    });

    it(`${mainType} + 配套商业 → 100% (1.0×)`, () => {
      const sink = new MessageSink();
      const scaled = calculateIndustrialCapacityIncreasePremium(
        itemWith("配套商业"),
        1_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(1_000_000);
    });

    it(`${mainType} + 其他配套建筑 → 50% (0.5×)`, () => {
      const sink = new MessageSink();
      const scaled = calculateIndustrialCapacityIncreasePremium(
        itemWith("其他配套"),
        1_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(500_000);
    });

    it(`${mainType} + 未设 supportingFacilityType → 50% (default)`, () => {
      const sink = new MessageSink();
      const scaled = calculateIndustrialCapacityIncreasePremium(
        itemWith(undefined),
        1_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(500_000);
    });
  }
});

describe("calculateIndustrialCapacityIncreasePremium — W1 / W0", () => {
  const types: MainIndustrialLandType[] = ["W1", "W0"];
  for (const mainType of types) {
    it(`${mainType} + 配套商业 → 100%`, () => {
      const sink = new MessageSink();
      const scaled = calculateIndustrialCapacityIncreasePremium(
        itemWith("配套商业"),
        2_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(2_000_000);
    });

    it(`${mainType} + 其他建筑面积 → 50%`, () => {
      const sink = new MessageSink();
      const scaled = calculateIndustrialCapacityIncreasePremium(
        itemWith("其他"),
        2_000_000,
        mainType,
        sink,
      );
      expect(scaled).toBe(1_000_000);
    });
  }
});

describe("calculateIndustrialCapacityIncreasePremium — no-scaling paths", () => {
  it("returns basePremium unchanged when isCapacityIncrease is false", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...itemWith("工业厂房"),
      isCapacityIncrease: false,
    };
    const scaled = calculateIndustrialCapacityIncreasePremium(
      item,
      1_000_000,
      "M1",
      sink,
    );
    expect(scaled).toBe(1_000_000);
    expect(sink.toArray()).toHaveLength(0);
  });

  it("emits an error when isCapacityIncrease is true but mainIndustrialLandType is missing", () => {
    const sink = new MessageSink();
    const scaled = calculateIndustrialCapacityIncreasePremium(
      itemWith("配套商业"),
      1_000_000,
      undefined,
      sink,
    );
    expect(scaled).toBe(1_000_000); // returns basePremium, doesn't zero
    const errors = sink.toArray();
    expect(errors.some((e) => e.level === "error")).toBe(true);
    expect(
      errors.some((e) => e.message.includes("mainIndustrialLandType")),
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Wrapper: end-to-end change-premium with capacity-increase
// ---------------------------------------------------------------------------

const basePrices: MarketPriceSet = {
  industrial: 3000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const baseParcel = (overrides: Partial<Parcel> = {}): Parcel => ({
  projectName: "测试",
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
});

const factoryItem = (gfa: number, id: string, extras: Partial<BuildingItem> = {}): BuildingItem => ({
  id,
  buildingType: "厂房",
  gfa,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
  ...extras,
});

describe("calculateChangePremiumWithCapacityIncrease — M1 factory → 0", () => {
  it("scales the per-item premium for an M1 capacity-increase factory to 0", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "M1" });
    const itemsBefore = [factoryItem(10000, "factory-1")];
    const itemsAfter = [
      factoryItem(20000, "factory-1", {
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "工业厂房",
      }),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: basePrices,
      itemsBefore,
      itemsAfter,
    });

    // Underlying change-premium: 20000×3000 - 10000×3000 = 30M
    expect(result.base.difference).toBe(30_000_000);
    expect(result.base.premium).toBe(30_000_000);

    // Capacity-increase layer: 工业厂房 on M1 → 0
    expect(result.capacityIncreasePremium).toBe(0);
    expect(result.itemResults).toHaveLength(1);
    expect(result.itemResults[0].scaled).toBe(true);
    expect(result.itemResults[0].basePremium).toBe(30_000_000);
    expect(result.itemResults[0].adjustedPremium).toBe(0);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — M0 commercial → 100%", () => {
  it("scales the per-item premium for an M0 capacity-increase 配套商业 to 100%", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "M0" });
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter = [
      factoryItem(1000, "shop-1", {
        buildingType: "商业",
        commercialFloor: "首层商业",
        propertyCondition: "允许分割转让",
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "配套商业",
        landTermYears: 40,
      }),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: { ...basePrices, commercial: 30000, office: 10000 },
      itemsBefore,
      itemsAfter,
    });

    // Underlying premium = 30000 × 1000 × 1 (首层商业, no landTerm diff, no
    // other factors) = 30,000,000.
    expect(result.base.difference).toBe(30_000_000);
    // Capacity-increase layer: 配套商业 on M0 → 100% = 30,000,000.
    expect(result.capacityIncreasePremium).toBe(30_000_000);
    expect(result.itemResults[0].adjustedPremium).toBe(30_000_000);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — M0 other supporting → 50%", () => {
  it("scales the per-item premium for an M0 capacity-increase 其他配套 to 50%", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "M0" });
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter = [
      factoryItem(1000, "support-1", {
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "其他配套",
      }),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: basePrices,
      itemsBefore,
      itemsAfter,
    });

    // basePremium = 3000 × 1000 = 3,000,000
    expect(result.itemResults[0].basePremium).toBe(3_000_000);
    // adjusted = 50% = 1,500,000
    expect(result.itemResults[0].adjustedPremium).toBe(1_500_000);
    expect(result.capacityIncreasePremium).toBe(1_500_000);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — W1 commercial → 100%", () => {
  it("scales the per-item premium for a W1 capacity-increase 配套商业 to 100%", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "W1" });
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter = [
      factoryItem(2000, "shop-2", {
        buildingType: "商业",
        commercialFloor: "首层商业",
        propertyCondition: "允许分割转让",
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "配套商业",
        landTermYears: 40,
      }),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: { ...basePrices, commercial: 30000, office: 10000 },
      itemsBefore,
      itemsAfter,
    });

    // base = 30000 × 2000 = 60,000,000
    expect(result.itemResults[0].basePremium).toBe(60_000_000);
    // W1 + 配套商业 → 100% → 60,000,000
    expect(result.itemResults[0].adjustedPremium).toBe(60_000_000);
    expect(result.capacityIncreasePremium).toBe(60_000_000);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — W0 other → 50%", () => {
  it("scales the per-item premium for a W0 capacity-increase 其他 to 50%", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "W0" });
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter = [
      factoryItem(4000, "warehouse-1", {
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "其他",
      }),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: basePrices,
      itemsBefore,
      itemsAfter,
    });

    // base = 3000 × 4000 = 12,000,000
    expect(result.itemResults[0].basePremium).toBe(12_000_000);
    // W0 + 其他 → 50% → 6,000,000
    expect(result.itemResults[0].adjustedPremium).toBe(6_000_000);
    expect(result.capacityIncreasePremium).toBe(6_000_000);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — items not flagged", () => {
  it("passes through items without isCapacityIncrease unchanged", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "M1" });
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter = [
      // A normal item, not flagged as a capacity increase.
      factoryItem(5000, "normal-1"),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: basePrices,
      itemsBefore,
      itemsAfter,
    });

    expect(result.itemResults).toHaveLength(1);
    expect(result.itemResults[0].scaled).toBe(false);
    expect(result.itemResults[0].basePremium).toBe(0);
    expect(result.itemResults[0].adjustedPremium).toBe(0);
    // The underlying premium is still 15M.
    expect(result.base.difference).toBe(15_000_000);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — mixed batch", () => {
  it("scales only the capacity-increase items in a mixed list", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel({ mainIndustrialLandType: "M0" });
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter: BuildingItem[] = [
      // Factory on M0: 0
      factoryItem(1000, "factory-x", {
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "工业厂房",
      }),
      // Commercial on M0: 100%
      factoryItem(2000, "shop-x", {
        buildingType: "商业",
        commercialFloor: "首层商业",
        propertyCondition: "允许分割转让",
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "配套商业",
        landTermYears: 40,
      }),
      // Other supporting on M0: 50%
      factoryItem(3000, "support-x", {
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "其他配套",
      }),
      // Normal item: not scaled
      factoryItem(4000, "normal-x"),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: { ...basePrices, commercial: 30000, office: 10000 },
      itemsBefore,
      itemsAfter,
    });

    expect(result.itemResults).toHaveLength(4);
    const byId = new Map(result.itemResults.map((r) => [r.itemId, r]));

    // M0 工业厂房 → 0
    expect(byId.get("factory-x")?.adjustedPremium).toBe(0);
    // M0 配套商业 → 100%: 30000 × 2000 = 60,000,000
    expect(byId.get("shop-x")?.adjustedPremium).toBe(60_000_000);
    // M0 其他配套 → 50%: 3000 × 3000 = 9,000,000 base, → 4,500,000
    expect(byId.get("support-x")?.adjustedPremium).toBe(4_500_000);
    // Normal item: not scaled
    expect(byId.get("normal-x")?.scaled).toBe(false);
    expect(byId.get("normal-x")?.adjustedPremium).toBe(0);

    // Total = 0 + 60M + 4.5M + 0 = 64,500,000
    expect(result.capacityIncreasePremium).toBe(64_500_000);
  });
});

describe("calculateChangePremiumWithCapacityIncrease — error on missing mainIndustrialLandType", () => {
  it("emits an error when an item is flagged but the parcel is missing mainIndustrialLandType", () => {
    const parcelBefore = baseParcel();
    const parcelAfter = baseParcel(); // no mainIndustrialLandType
    const itemsBefore: BuildingItem[] = [];
    const itemsAfter = [
      factoryItem(1000, "factory-y", {
        isCapacityIncrease: true,
        isSupportingFacility: true,
        supportingFacilityType: "工业厂房",
      }),
    ];

    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore,
      parcelAfter,
      prices: basePrices,
      itemsBefore,
      itemsAfter,
    });

    // The error should surface in the after snapshot.
    expect(
      result.base.afterResult.validationMessages.some(
        (m) =>
          m.level === "error" && m.message.includes("mainIndustrialLandType"),
      ),
    ).toBe(true);
    // The per-item result still carries the message.
    expect(
      result.itemResults[0].validationMessages.some(
        (m) => m.message.includes("mainIndustrialLandType"),
      ),
    ).toBe(true);
  });
});