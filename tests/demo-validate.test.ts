// Tests for the runtime JSON demo-input validator.
//
// Covers both happy paths and every error category listed in the task:
// missing/invalid parcels, prices, items, parcelBefore/parcelAfter,
// itemsBefore/itemsAfter, required item fields, invalid enum values,
// non-positive numeric fields.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { parseDemoJson, validateDemoFile } from "../src/demo/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

const validParcel = {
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

const validPrices = {
  industrial: 3000,
  residential: 20000,
  commercial: 30000,
  office: 10000,
  priceSource: "示例数据",
  priceDate: "2026-06-17",
};

const validItem = {
  id: "i1",
  buildingType: "厂房",
  gfa: 20000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
};

// ---------------------------------------------------------------------------
// valid inputs
// ---------------------------------------------------------------------------

describe("validator — valid new-supply", () => {
  it("accepts the bundled new-supply sample", () => {
    const file = parseDemoJson(
      JSON.stringify({
        calculationType: "new-supply",
        input: { parcel: validParcel, prices: validPrices, items: [validItem] },
      }),
    );
    expect(file.calculationType).toBe("new-supply");
  });

  it("accepts the on-disk examples/new-supply.sample.json", () => {
    const path = resolve(repoRoot, "examples/new-supply.sample.json");
    const file = parseDemoJson(
      readFileSync(path, "utf8"),
      "examples/new-supply.sample.json",
    );
    expect(file.calculationType).toBe("new-supply");
  });

  it("accepts items with optional enum fields", () => {
    const file = parseDemoJson(
      JSON.stringify({
        calculationType: "new-supply",
        input: {
          parcel: validParcel,
          prices: validPrices,
          items: [
            {
              ...validItem,
              commercialFloor: "第二层商业",
              isAffordableHousing: true,
              affordableHousingType: "公共租赁住房",
            },
          ],
        },
      }),
    );
    expect(file.calculationType).toBe("new-supply");
  });
});

describe("validator — valid change-premium", () => {
  it("accepts the bundled change-premium sample", () => {
    const file = parseDemoJson(
      JSON.stringify({
        calculationType: "change-premium",
        input: {
          parcelBefore: validParcel,
          parcelAfter: validParcel,
          prices: validPrices,
          itemsBefore: [validItem],
          itemsAfter: [validItem],
        },
      }),
    );
    expect(file.calculationType).toBe("change-premium");
  });

  it("accepts the on-disk examples/change-premium.sample.json", () => {
    const path = resolve(repoRoot, "examples/change-premium.sample.json");
    const file = parseDemoJson(
      readFileSync(path, "utf8"),
      "examples/change-premium.sample.json",
    );
    expect(file.calculationType).toBe("change-premium");
  });
});

// ---------------------------------------------------------------------------
// error reporting shape
// ---------------------------------------------------------------------------

describe("validator — error shape", () => {
  it("returns errors via validateDemoFile without throwing", () => {
    const { value, errors } = validateDemoFile({ calculationType: "wat" });
    expect(value).toBeNull();
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((e) => e.level === "error")).toBe(true);
  });

  it("parseDemoJson throws DemoInputError listing all issues", () => {
    expect(() =>
      parseDemoJson(JSON.stringify({ calculationType: "wat" })),
    ).toThrow(/共 \d+ 处错误/);
  });
});

// ---------------------------------------------------------------------------
// new-supply errors
// ---------------------------------------------------------------------------

describe("validator — invalid new-supply", () => {
  it("rejects missing parcel", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: { prices: validPrices, items: [validItem] },
        }),
      ),
    ).toThrow(/parcel/);
  });

  it("rejects missing prices", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: { parcel: validParcel, items: [validItem] },
        }),
      ),
    ).toThrow(/prices/);
  });

  it("rejects missing items", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: { parcel: validParcel, prices: validPrices },
        }),
      ),
    ).toThrow(/items/);
  });

  it("rejects empty projectName", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: {
            parcel: { ...validParcel, projectName: "" },
            prices: validPrices,
            items: [validItem],
          },
        }),
      ),
    ).toThrow(/projectName/);
  });

  it("rejects non-positive landArea", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: {
            parcel: { ...validParcel, landArea: 0 },
            prices: validPrices,
            items: [validItem],
          },
        }),
      ),
    ).toThrow(/landArea/);
  });

  it("rejects negative totalGfa", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: {
            parcel: { ...validParcel, totalGfa: -1 },
            prices: validPrices,
            items: [validItem],
          },
        }),
      ),
    ).toThrow(/totalGfa/);
  });

  it("rejects NaN totalGfa", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: { ...validParcel, totalGfa: Number.NaN },
        prices: validPrices,
        items: [validItem],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("totalGfa"))).toBe(true);
  });

  it("rejects invalid parcel supplyMethod enum", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: { ...validParcel, supplyMethod: "通过摇号" },
        prices: validPrices,
        items: [validItem],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("supplyMethod"))).toBe(true);
  });

  it("rejects invalid parcel mainLandUse enum", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: { ...validParcel, mainLandUse: "仓储" },
        prices: validPrices,
        items: [validItem],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("mainLandUse"))).toBe(true);
  });

  it("rejects negative price", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: { ...validPrices, industrial: -10 },
        items: [validItem],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("industrial"))).toBe(true);
  });

  it("rejects non-positive item gfa", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: {
            parcel: validParcel,
            prices: validPrices,
            items: [{ ...validItem, gfa: 0 }],
          },
        }),
      ),
    ).toThrow(/gfa/);
  });

  it("rejects non-positive item landTermYears", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "new-supply",
          input: {
            parcel: validParcel,
            prices: validPrices,
            items: [{ ...validItem, landTermYears: 0 }],
          },
        }),
      ),
    ).toThrow(/landTermYears/);
  });

  it("rejects empty item id", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: validPrices,
        items: [{ ...validItem, id: "" }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("id"))).toBe(true);
  });

  it("rejects invalid item buildingType enum", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: validPrices,
        items: [{ ...validItem, buildingType: "体育馆" }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("buildingType"))).toBe(true);
  });

  it("rejects invalid item propertyCondition enum", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: validPrices,
        items: [{ ...validItem, propertyCondition: "可转让" }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("propertyCondition"))).toBe(true);
  });

  it("rejects missing item isGovernmentOwned boolean", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: validPrices,
        items: [{ ...validItem, isGovernmentOwned: undefined }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("isGovernmentOwned"))).toBe(true);
  });

  it("rejects invalid item commercialFloor enum", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: validPrices,
        items: [{ ...validItem, commercialFloor: "第五层" }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("commercialFloor"))).toBe(true);
  });

  it("rejects invalid item undergroundType enum", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: validPrices,
        items: [{ ...validItem, isUnderground: true, undergroundType: "地下车库" }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.endsWith("undergroundType"))).toBe(true);
  });

  it("accumulates multiple errors at once", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "new-supply",
      input: {
        parcel: { ...validParcel, projectName: "", landArea: -1 },
        prices: validPrices,
        items: [{ ...validItem, gfa: -5 }],
      },
    });
    expect(value).toBeNull();
    // projectName + landArea + gfa = at least 3
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------------------
// change-premium errors
// ---------------------------------------------------------------------------

describe("validator — invalid change-premium", () => {
  const cpInput = {
    parcelBefore: validParcel,
    parcelAfter: validParcel,
    prices: validPrices,
    itemsBefore: [validItem],
    itemsAfter: [validItem],
  };

  it("rejects missing parcelBefore", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "change-premium",
          input: { ...cpInput, parcelBefore: undefined },
        }),
      ),
    ).toThrow(/parcelBefore/);
  });

  it("rejects missing parcelAfter", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "change-premium",
          input: { ...cpInput, parcelAfter: undefined },
        }),
      ),
    ).toThrow(/parcelAfter/);
  });

  it("rejects missing itemsBefore", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "change-premium",
          input: { ...cpInput, itemsBefore: undefined },
        }),
      ),
    ).toThrow(/itemsBefore/);
  });

  it("rejects missing itemsAfter", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "change-premium",
          input: { ...cpInput, itemsAfter: undefined },
        }),
      ),
    ).toThrow(/itemsAfter/);
  });

  it("rejects invalid parcelAfter enum independently of parcelBefore", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "change-premium",
      input: {
        ...cpInput,
        parcelAfter: { ...validParcel, projectType: "未来项目" },
      },
    });
    expect(value).toBeNull();
    expect(
      errors.some(
        (e) => e.field.includes("parcelAfter") && e.field.endsWith("projectType"),
      ),
    ).toBe(true);
  });

  it("rejects invalid itemsAfter item", () => {
    const { value, errors } = validateDemoFile({
      calculationType: "change-premium",
      input: {
        ...cpInput,
        itemsAfter: [{ ...validItem, gfa: -1 }],
      },
    });
    expect(value).toBeNull();
    expect(errors.some((e) => e.field.includes("itemsAfter[0].gfa"))).toBe(true);
  });
});
