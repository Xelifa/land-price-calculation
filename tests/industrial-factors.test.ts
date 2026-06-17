// Tests for the industry-orientation and industry-project-type factors
// implemented per rules/RULES_INDUSTRIAL.md §2 and §3.

import { describe, it, expect } from "vitest";

import {
  calculateNewSupplyLandPrice,
  getIndustryOrientationFactor,
  getIndustryProjectTypeFactor,
  MessageSink,
} from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

const baseParcel: Parcel = {
  projectName: "测试-产业",
  parcelId: "IND-001",
  landArea: 10000,
  supplyMethod: "招拍挂",
  calculationType: "新供应土地",
  calculationDate: "2026-06-17",
  mainLandUse: "工业",
  projectType: "普通项目",
  totalGfa: 50000,
  governmentOwnedGfa: 0,
};

const basePrices: MarketPriceSet = {
  industrial: 3000,
  m0: 4000,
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

function factorPair(): {
  orientation: number;
  projectType: number;
  messages: ReturnType<InstanceType<typeof MessageSink>["toArray"]>;
} {
  const sink = new MessageSink();
  return {
    orientation: 0,
    projectType: 0,
    messages: sink.toArray(),
  };
}

// ---------------------------------------------------------------------------
// industry-orientation factor
// ---------------------------------------------------------------------------

describe("getIndustryOrientationFactor", () => {
  it("returns 1 when isIndustryOriented is false", () => {
    const sink = new MessageSink();
    const f = getIndustryOrientationFactor(baseItem, baseParcel, sink);
    expect(f).toBe(1);
    expect(sink.toArray()).toHaveLength(0);
  });

  it("returns 0.5 for a qualified industry item on a 普通项目 parcel", () => {
    const sink = new MessageSink();
    const item: BuildingItem = { ...baseItem, isIndustryOriented: true };
    const f = getIndustryOrientationFactor(item, baseParcel, sink);
    expect(f).toBe(0.5);
    // An info note about the manual-review check should be emitted.
    const notes = sink.toArray();
    expect(
      notes.some(
        (m) =>
          m.level === "info" && m.message.includes("产业发展导向修正系数"),
      ),
    ).toBe(true);
  });

  it("returns 1 + warning when isIndustryOriented is true on 城市更新", () => {
    const sink = new MessageSink();
    const item: BuildingItem = { ...baseItem, isIndustryOriented: true };
    const parcel: Parcel = { ...baseParcel, projectType: "城市更新" };
    const f = getIndustryOrientationFactor(item, parcel, sink);
    expect(f).toBe(1);
    const notes = sink.toArray();
    expect(
      notes.some(
        (m) =>
          m.level === "warning" && m.message.includes("不适用于 城市更新"),
      ),
    ).toBe(true);
  });

  it("returns 1 + warning when isIndustryOriented is true on 留用土地", () => {
    const sink = new MessageSink();
    const item: BuildingItem = { ...baseItem, isIndustryOriented: true };
    const parcel: Parcel = { ...baseParcel, projectType: "留用土地" };
    const f = getIndustryOrientationFactor(item, parcel, sink);
    expect(f).toBe(1);
    expect(
      sink
        .toArray()
        .some(
          (m) =>
            m.level === "warning" && m.message.includes("不适用于 留用土地"),
        ),
    ).toBe(true);
  });

  it("returns 1 + warning when isIndustryOriented is true on 棚户区改造", () => {
    const sink = new MessageSink();
    const item: BuildingItem = { ...baseItem, isIndustryOriented: true };
    const parcel: Parcel = { ...baseParcel, projectType: "棚户区改造" };
    const f = getIndustryOrientationFactor(item, parcel, sink);
    expect(f).toBe(1);
    expect(
      sink
        .toArray()
        .some(
          (m) =>
            m.level === "warning" && m.message.includes("不适用于 棚户区改造"),
        ),
    ).toBe(true);
  });

  it("returns 1 (no warning) for 配套商业 supporting facility", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      buildingType: "商业",
      isIndustryOriented: true,
      isSupportingFacility: true,
      supportingFacilityType: "配套商业",
      propertyCondition: "允许分割转让",
      commercialFloor: "首层商业",
    };
    const f = getIndustryOrientationFactor(item, baseParcel, sink);
    expect(f).toBe(1);
    // Per the rules, this is a no-op (not a warning).
    expect(sink.toArray()).toHaveLength(0);
  });

  it("treats other supportingFacilityType values as not-配套商业", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      isSupportingFacility: true,
      supportingFacilityType: "其他配套",
    };
    const f = getIndustryOrientationFactor(item, baseParcel, sink);
    expect(f).toBe(0.5);
  });
});

// ---------------------------------------------------------------------------
// industry-project-type factor
// ---------------------------------------------------------------------------

describe("getIndustryProjectTypeFactor", () => {
  it("returns 1 when industryProjectType is undefined", () => {
    const sink = new MessageSink();
    const f = getIndustryProjectTypeFactor(baseItem, baseParcel, sink);
    expect(f).toBe(1);
    expect(sink.toArray()).toHaveLength(0);
  });

  it("returns 0.6 for 重点产业项目-联合申请", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "重点产业项目-联合申请",
    };
    expect(getIndustryProjectTypeFactor(item, baseParcel, sink)).toBe(0.6);
  });

  it("returns 0.7 for 重点产业项目-单一意向单位", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "重点产业项目-单一意向单位",
    };
    expect(getIndustryProjectTypeFactor(item, baseParcel, sink)).toBe(0.7);
  });

  it("returns 0.7 for 总部项目", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "总部项目",
    };
    expect(getIndustryProjectTypeFactor(item, baseParcel, sink)).toBe(0.7);
  });

  it("returns 1 for 一般产业项目", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "一般产业项目",
    };
    expect(getIndustryProjectTypeFactor(item, baseParcel, sink)).toBe(1);
  });

  it("returns 1 + warning for 城市更新", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "重点产业项目-联合申请",
    };
    const parcel: Parcel = { ...baseParcel, projectType: "城市更新" };
    expect(getIndustryProjectTypeFactor(item, parcel, sink)).toBe(1);
    expect(
      sink
        .toArray()
        .some(
          (m) =>
            m.level === "warning" && m.message.includes("不适用于 城市更新"),
        ),
    ).toBe(true);
  });

  it("returns 1 + warning for 留用土地", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "重点产业项目-联合申请",
    };
    const parcel: Parcel = { ...baseParcel, projectType: "留用土地" };
    expect(getIndustryProjectTypeFactor(item, parcel, sink)).toBe(1);
    expect(
      sink
        .toArray()
        .some(
          (m) =>
            m.level === "warning" && m.message.includes("不适用于 留用土地"),
        ),
    ).toBe(true);
  });

  it("returns 1 + warning for 棚户区改造", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      industryProjectType: "一般产业项目",
    };
    const parcel: Parcel = { ...baseParcel, projectType: "棚户区改造" };
    expect(getIndustryProjectTypeFactor(item, parcel, sink)).toBe(1);
    expect(
      sink
        .toArray()
        .some(
          (m) =>
            m.level === "warning" && m.message.includes("不适用于 棚户区改造"),
        ),
    ).toBe(true);
  });

  it("does NOT emit a warning on excluded project types when industryProjectType is undefined", () => {
    const sink = new MessageSink();
    const item: BuildingItem = baseItem;
    const parcel: Parcel = { ...baseParcel, projectType: "城市更新" };
    expect(getIndustryProjectTypeFactor(item, parcel, sink)).toBe(1);
    expect(sink.toArray()).toHaveLength(0);
  });

  it("returns 1 (no warning) for 配套商业", () => {
    const sink = new MessageSink();
    const item: BuildingItem = {
      ...baseItem,
      buildingType: "商业",
      isSupportingFacility: true,
      supportingFacilityType: "配套商业",
      industryProjectType: "重点产业项目-联合申请",
      propertyCondition: "允许分割转让",
      commercialFloor: "首层商业",
    };
    expect(getIndustryProjectTypeFactor(item, baseParcel, sink)).toBe(1);
    expect(sink.toArray()).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// end-to-end: calculateNewSupplyLandPrice with industry factors wired in
// ---------------------------------------------------------------------------

describe("calculateNewSupplyLandPrice — industry factors wired", () => {
  it("applies 0.5 + 0.6 = 0.3 for a qualified industry + 联合申请 item", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
    };
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(0.6);
    expect(r.factorChain.finalFactor).toBeCloseTo(0.3, 6);
    // Land price = 3000 × 10000 × 0.3 = 9,000,000
    expect(r.itemLandPrice).toBe(9_000_000);
  });

  it("applies 0.5 + 0.7 = 0.35 for 单一意向单位", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-单一意向单位",
    };
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(0.7);
    expect(r.factorChain.finalFactor).toBeCloseTo(0.35, 6);
    // 3000 × 10000 × 0.35 = 10,500,000
    expect(r.itemLandPrice).toBe(10_500_000);
  });

  it("applies 0.5 + 0.7 = 0.35 for 总部项目", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "总部项目",
    };
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(0.7);
  });

  it("applies 0.5 + 1 = 0.5 for 单一意向单位 一般产业项目 (fallback to 1)", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "一般产业项目",
    };
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(0.5);
    expect(r.factorChain.industryProjectTypeFactor).toBe(1);
  });

  it("forces 1 + 1 on 城市更新 project type and emits warnings", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
    };
    const parcel: Parcel = { ...baseParcel, projectType: "城市更新" };
    const result = calculateNewSupplyLandPrice({
      parcel,
      prices: basePrices,
      items: [item],
    });
    const r = result.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(1);
    expect(r.factorChain.industryProjectTypeFactor).toBe(1);
    // Both warnings should appear in the result's validation messages.
    const warnings = result.validationMessages.filter(
      (m) => m.level === "warning",
    );
    expect(
      warnings.some((m) => m.message.includes("不适用于 城市更新")),
    ).toBe(true);
  });

  it("forces 1 + 1 on 留用土地 project type and emits warnings", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
    };
    const parcel: Parcel = { ...baseParcel, projectType: "留用土地" };
    const result = calculateNewSupplyLandPrice({
      parcel,
      prices: basePrices,
      items: [item],
    });
    expect(result.itemResults[0].factorChain.industryOrientationFactor).toBe(1);
    expect(result.itemResults[0].factorChain.industryProjectTypeFactor).toBe(1);
    expect(
      result.validationMessages.some((m) =>
        m.message.includes("不适用于 留用土地"),
      ),
    ).toBe(true);
  });

  it("forces 1 + 1 on 棚户区改造 project type and emits warnings", () => {
    const item: BuildingItem = {
      ...baseItem,
      isIndustryOriented: true,
      industryProjectType: "重点产业项目-联合申请",
    };
    const parcel: Parcel = { ...baseParcel, projectType: "棚户区改造" };
    const result = calculateNewSupplyLandPrice({
      parcel,
      prices: basePrices,
      items: [item],
    });
    expect(result.itemResults[0].factorChain.industryOrientationFactor).toBe(1);
    expect(result.itemResults[0].factorChain.industryProjectTypeFactor).toBe(1);
    expect(
      result.validationMessages.some((m) =>
        m.message.includes("不适用于 棚户区改造"),
      ),
    ).toBe(true);
  });

  it("excludes 配套商业 from both industry factors", () => {
    const item: BuildingItem = {
      ...baseItem,
      buildingType: "商业",
      isIndustryOriented: true,
      isSupportingFacility: true,
      supportingFacilityType: "配套商业",
      industryProjectType: "重点产业项目-联合申请",
      propertyCondition: "允许分割转让",
      commercialFloor: "首层商业",
    };
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      // office price is required to avoid the unrelated
      // "未录入办公市场价格" warning that the engine emits for any
      // above-ground 商业 item.
      prices: { ...basePrices, commercial: 30000, office: 10000 },
      items: [item],
    });
    const r = result.itemResults[0];
    expect(r.factorChain.industryOrientationFactor).toBe(1);
    expect(r.factorChain.industryProjectTypeFactor).toBe(1);
    // No industry-related warnings should be emitted (this is normal,
    // not an error). Unrelated engine warnings (e.g. office-floor
    // notes) are out of scope for this test.
    const industryWarnings = result.validationMessages.filter(
      (m) =>
        m.level === "warning" &&
        (m.message.includes("产业发展导向") ||
          m.message.includes("产业项目类型")),
    );
    expect(industryWarnings).toHaveLength(0);
  });

  it("keeps isIndustryOriented=false as factor 1 (backward compat)", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [baseItem],
    });
    expect(result.itemResults[0].factorChain.industryOrientationFactor).toBe(1);
    expect(result.itemResults[0].factorChain.industryProjectTypeFactor).toBe(1);
    expect(result.itemResults[0].itemLandPrice).toBe(30_000_000);
  });
});