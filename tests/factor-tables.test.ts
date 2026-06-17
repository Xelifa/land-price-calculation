import { describe, it, expect } from "vitest";
import {
  AFFORDABLE_HOUSING_TABLE,
  BUILDING_TYPE_TABLE,
  COMMERCIAL_FLOOR_TABLE,
  LAND_TERM_PARAMS,
  PROPERTY_CONDITION_TABLE,
  UNDERGROUND_SPACE_TABLE,
} from "../src/data/index.js";
import {
  DEFAULT_FACTOR,
  type AffordableHousingType,
  type ApplicablePriceType,
  type BuildingType,
  type CommercialFloor,
  type PropertyCondition,
  type PropertyConditionGroup,
  type UndergroundType,
} from "../src/types/index.js";

describe("types layer", () => {
  it("exposes DEFAULT_FACTOR as 1", () => {
    expect(DEFAULT_FACTOR).toBe(1);
  });
});

describe("building-type table (rules §2)", () => {
  it("covers every BuildingType", () => {
    // Spot-check a representative from each applicable-price category.
    const samples: BuildingType[] = [
      "厂房", // 工业
      "研发用房", // 新型产业
      "住宅", // 住宅
      "办公", // 办公
      "商业", // 商业
      "旅馆业建筑", // 酒店
      "文化设施", // 公共管理与服务设施
      "公用设施", // 公用设施
    ];
    for (const t of samples) {
      expect(BUILDING_TYPE_TABLE[t]).toBeDefined();
    }
  });

  it("maps 厂房 to 工业 with factor 1 and group type1", () => {
    const entry = BUILDING_TYPE_TABLE["厂房"];
    expect(entry.applicablePriceType).toBe("工业");
    expect(entry.buildingTypeFactor).toBe(1);
    expect(entry.propertyGroup).toBe("type1");
  });

  it("maps 宿舍 to 住宅 with factor 0.6 and group type3", () => {
    const entry = BUILDING_TYPE_TABLE["宿舍"];
    expect(entry.applicablePriceType).toBe("住宅");
    expect(entry.buildingTypeFactor).toBe(0.6);
    expect(entry.propertyGroup).toBe("type3");
  });

  it("maps 住宅 to factor 1, group type3", () => {
    const entry = BUILDING_TYPE_TABLE["住宅"];
    expect(entry.applicablePriceType).toBe("住宅");
    expect(entry.buildingTypeFactor).toBe(1);
    expect(entry.propertyGroup).toBe("type3");
  });
});

describe("affordable-housing table (rules §3)", () => {
  it("returns 0.01 for 公共租赁住房", () => {
    expect(AFFORDABLE_HOUSING_TABLE["公共租赁住房"].factor).toBe(0.01);
  });

  it("returns 0.04 for 保障性租赁住房-政府组织配租", () => {
    expect(AFFORDABLE_HOUSING_TABLE["保障性租赁住房-政府组织配租"].factor).toBe(0.04);
  });

  it("returns 0.2 for 保障性租赁住房-社会主体出租", () => {
    expect(AFFORDABLE_HOUSING_TABLE["保障性租赁住房-社会主体出租"].factor).toBe(0.2);
  });

  it("marks 配售型保障性住房 as manual review (factor null)", () => {
    const entry = AFFORDABLE_HOUSING_TABLE["配售型保障性住房"];
    expect(entry.factor).toBeNull();
    expect(entry.requiresManualReview).toBe(true);
  });
});

describe("land-term params table (rules §4)", () => {
  it("uses r=0.041, n=70 for 住宅", () => {
    const p = LAND_TERM_PARAMS["住宅"];
    expect(p.r).toBe(0.041);
    expect(p.n).toBe(70);
  });

  it("uses r=0.046, n=40 for 商业", () => {
    const p = LAND_TERM_PARAMS["商业"];
    expect(p.r).toBe(0.046);
    expect(p.n).toBe(40);
  });

  it("uses r=0.047, n=40 for 办公", () => {
    const p = LAND_TERM_PARAMS["办公"];
    expect(p.r).toBe(0.047);
    expect(p.n).toBe(40);
  });

  it("uses r=0.044, n=30 for 工业", () => {
    const p = LAND_TERM_PARAMS["工业"];
    expect(p.r).toBe(0.044);
    expect(p.n).toBe(30);
  });

  it("covers every applicable price type", () => {
    const allPrices: ApplicablePriceType[] = [
      "住宅", "商业", "办公", "工业", "新型产业", "酒店",
      "公共管理与服务设施", "公用设施",
    ];
    for (const t of allPrices) {
      expect(LAND_TERM_PARAMS[t]).toBeDefined();
    }
  });
});

describe("property-condition table (rules §5)", () => {
  it("type1: 不得转让 1, 限整体转让 1.5, 允许分割转让 5", () => {
    const row = PROPERTY_CONDITION_TABLE["type1"];
    expect(row["不得转让"]).toBe(1);
    expect(row["限整体转让"]).toBe(1.5);
    expect(row["允许分割转让"]).toBe(5);
  });

  it("type3: 不得转让 0.3, 限整体转让 0.8, 允许分割转让 1", () => {
    const row = PROPERTY_CONDITION_TABLE["type3"];
    expect(row["不得转让"]).toBe(0.3);
    expect(row["限整体转让"]).toBe(0.8);
    expect(row["允许分割转让"]).toBe(1);
  });

  it("type4to9: 不得转让 0.6, 限整体转让 0.8, 允许分割转让 1", () => {
    const row = PROPERTY_CONDITION_TABLE["type4to9"];
    expect(row["不得转让"]).toBe(0.6);
    expect(row["限整体转让"]).toBe(0.8);
    expect(row["允许分割转让"]).toBe(1);
  });

  it("type11to15: 不得转让 1, 限整体转让 1.3, 允许分割转让 1.7", () => {
    const row = PROPERTY_CONDITION_TABLE["type11to15"];
    expect(row["不得转让"]).toBe(1);
    expect(row["限整体转让"]).toBe(1.3);
    expect(row["允许分割转让"]).toBe(1.7);
  });

  it("covers every property-condition group × condition combination", () => {
    const groups: PropertyConditionGroup[] = [
      "type1", "type2", "type3", "type4to9", "type10", "type11to15",
    ];
    const conditions: PropertyCondition[] = [
      "不得转让", "限整体转让", "允许分割转让",
    ];
    for (const g of groups) {
      for (const c of conditions) {
        expect(typeof PROPERTY_CONDITION_TABLE[g][c]).toBe("number");
      }
    }
  });
});

describe("commercial-floor table (rules §6)", () => {
  it("first floor 1, second 0.6, third 0.5, fourth+ 0.4", () => {
    expect(COMMERCIAL_FLOOR_TABLE["首层商业"]).toBe(1);
    expect(COMMERCIAL_FLOOR_TABLE["第二层商业"]).toBe(0.6);
    expect(COMMERCIAL_FLOOR_TABLE["第三层商业"]).toBe(0.5);
    expect(COMMERCIAL_FLOOR_TABLE["第四层及以上商业"]).toBe(0.4);
  });

  it("covers every CommercialFloor key", () => {
    const floors: CommercialFloor[] = [
      "首层商业", "第二层商业", "第三层商业", "第四层及以上商业",
    ];
    for (const f of floors) {
      expect(COMMERCIAL_FLOOR_TABLE[f]).toBeDefined();
    }
  });
});

describe("underground-space table (rules §7)", () => {
  it("交通设施或综合管廊 0.1, 其他地下空间 0.3", () => {
    expect(UNDERGROUND_SPACE_TABLE["交通设施或综合管廊"]).toBe(0.1);
    expect(UNDERGROUND_SPACE_TABLE["其他地下空间"]).toBe(0.3);
  });

  it("covers every UndergroundType key", () => {
    const types: UndergroundType[] = [
      "交通设施或综合管廊", "其他地下空间",
    ];
    for (const t of types) {
      expect(UNDERGROUND_SPACE_TABLE[t]).toBeDefined();
    }
  });
});
