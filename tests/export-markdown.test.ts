// Tests for the Markdown export helpers.

import { describe, it, expect } from "vitest";

import {
  formatFactorChainSection,
  formatItemResultsSection,
  formatMarketPriceSection,
  formatNewSupplyResult,
  formatParcelSection,
  formatTotalSection,
  formatValidationSection,
  formatChangePremiumResult,
} from "../src/export/markdown.js";
import {
  calculateChangePremium,
  calculateNewSupplyLandPrice,
} from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";
import type { ValidationMessage } from "../src/types/validation.js";

const baseParcel: Parcel = {
  projectName: "测试宗地",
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
  residential: 20000,
  commercial: 30000,
  office: 10000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const baseItem: BuildingItem = {
  id: "i1",
  buildingType: "厂房",
  gfa: 20000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
};

describe("formatParcelSection", () => {
  it("contains all required parcel fields", () => {
    const md = formatParcelSection(baseParcel);
    expect(md).toContain("## 一、宗地基础信息");
    expect(md).toContain("测试宗地");
    expect(md).toContain("T-001");
    expect(md).toContain("10000");
    expect(md).toContain("招拍挂");
    expect(md).toContain("工业");
  });
});

describe("formatMarketPriceSection", () => {
  it("lists all price types and the source", () => {
    const md = formatMarketPriceSection(basePrices);
    expect(md).toContain("## 二、市场价格输入");
    expect(md).toContain("住宅");
    expect(md).toContain("商业");
    expect(md).toContain("办公");
    expect(md).toContain("工业");
    expect(md).toContain("3000");
    expect(md).toContain("示例");
  });

  it("marks missing prices with em dash", () => {
    const md = formatMarketPriceSection({});
    expect(md).toContain("—");
  });
});

describe("formatItemResultsSection", () => {
  it("renders an item table with required columns", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [baseItem],
    });
    const md = formatItemResultsSection(result);
    expect(md).toContain("## 五、分项测算结果");
    expect(md).toContain("i1");
    expect(md).toContain("厂房");
    expect(md).toContain("20000");
    expect(md).toContain("适用价格类型");
    expect(md).toContain("综合系数");
  });

  it("handles empty item lists", () => {
    const md = formatItemResultsSection({
      itemResults: [],
      totalLandPrice: 0,
      totalChargeableGfa: 0,
      averageFloorLandPrice: 0,
      validationMessages: [],
    });
    expect(md).toContain("（无建筑面积分项）");
  });
});

describe("formatFactorChainSection", () => {
  it("renders all required factor chain entries", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [baseItem],
    });
    const md = formatFactorChainSection(result);
    expect(md).toContain("建筑类型修正系数");
    expect(md).toContain("土地使用年期修正系数");
    expect(md).toContain("产权条件修正系数");
    expect(md).toContain("保障性住房修正系数");
    expect(md).toContain("产业发展导向修正系数");
    expect(md).toContain("产业项目类型修正系数");
    expect(md).toContain("地上商业楼层修正系数");
    expect(md).toContain("地下空间修正系数");
    expect(md).toContain("项目修正系数");
    expect(md).toContain("综合系数");
  });

  it("includes the formula text from the engine", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [baseItem],
    });
    const md = formatFactorChainSection(result);
    expect(md).toContain("公式");
  });
});

describe("formatValidationSection", () => {
  it("renders empty state when no messages", () => {
    const md = formatValidationSection([]);
    expect(md).toContain("（无校验消息）");
  });

  it("renders error / warning / info with icons", () => {
    const messages: ValidationMessage[] = [
      { level: "error", field: "x", message: "x-error" },
      { level: "warning", field: "y", message: "y-warn" },
      { level: "info", field: "z", message: "z-info" },
    ];
    const md = formatValidationSection(messages);
    expect(md).toContain("❌ 错误");
    expect(md).toContain("⚠️ 警告");
    expect(md).toContain("ℹ️ 提示");
    expect(md).toContain("x-error");
    expect(md).toContain("y-warn");
    expect(md).toContain("z-info");
  });
});

describe("formatTotalSection", () => {
  it("includes parcel total, chargeable GFA, average floor price", () => {
    const md = formatTotalSection({
      itemResults: [],
      totalLandPrice: 60_000_000,
      totalChargeableGfa: 20000,
      averageFloorLandPrice: 3000,
      validationMessages: [],
    });
    expect(md).toContain("## 六、宗地总地价");
    expect(md).toContain("60000000");
    expect(md).toContain("20000");
    expect(md).toContain("3000");
  });
});

describe("formatNewSupplyResult", () => {
  it("composes a full report with all 7 sections", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: baseParcel,
      prices: basePrices,
      items: [baseItem],
    });
    const md = formatNewSupplyResult(baseParcel, basePrices, result);
    expect(md).toContain("# 地价测算结果");
    expect(md).toContain("## 一、宗地基础信息");
    expect(md).toContain("## 二、市场价格输入");
    expect(md).toContain("## 三、建筑面积分项");
    expect(md).toContain("## 四、系数匹配结果");
    expect(md).toContain("## 五、分项测算结果");
    expect(md).toContain("## 六、宗地总地价");
    expect(md).toContain("## 七、规则校验与人工判断项");
  });
});

describe("formatChangePremiumResult", () => {
  it("composes a full change-premium report with before/after sections", () => {
    const parcel = { ...baseParcel, calculationType: "变更补缴" as const };
    const result = calculateChangePremium({
      parcelBefore: parcel,
      parcelAfter: parcel,
      prices: basePrices,
      itemsBefore: [baseItem],
      itemsAfter: [{ ...baseItem, id: "a1", gfa: 40000 }],
    });
    const md = formatChangePremiumResult(result, "测试宗地");
    expect(md).toContain("# 变更补缴测算结果");
    expect(md).toContain("测试宗地");
    expect(md).toContain("## 一、变更前宗地基础信息");
    expect(md).toContain("## 二、变更后宗地基础信息");
    expect(md).toContain("## 三、变更前分项测算结果");
    expect(md).toContain("## 四、变更后分项测算结果");
    expect(md).toContain("变更前地价");
    expect(md).toContain("变更后地价");
    expect(md).toContain("应补缴地价");
  });
});
