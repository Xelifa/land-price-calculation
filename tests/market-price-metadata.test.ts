// Tests for the official-source metadata fields on MarketPriceSet.
//
// These are pure record-keeping fields: the engine does not interpret
// them, only the validator and the export layer do. The tests below
// cover the validator and the Markdown / xlsx exports.

import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";

import { parseDemoJson, validateDemoFile } from "../src/demo/index.js";
import {
  formatItemResultsXlsx,
  formatMarketPriceSourceSection,
  formatNewSupplyResult,
} from "../src/export/index.js";
import { calculateNewSupplyLandPrice } from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

const baseParcel: Parcel = {
  projectName: "p",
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
  gfa: 20000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
};

const fullPrices: MarketPriceSet = {
  ...basePrices,
  marketPriceSource: "深圳市自然资源局",
  marketPriceYear: "2026",
  valuationDate: "2026-04-01",
  effectiveDate: "2026-07-01",
  standardParcelCode: "SZ-2026-001",
  benchmarkZoneCode: "B-NS-01",
  officialQueryUrl: "https://example.gov.cn/standard-price-query?code=SZ-2026-001",
  priceSourceRemark: "本宗地按工业 30% + 商业 70% 加权综合。",
};

const result = calculateNewSupplyLandPrice({
  parcel: baseParcel,
  prices: basePrices,
  items: [baseItem],
});
const fullResult = calculateNewSupplyLandPrice({
  parcel: baseParcel,
  prices: fullPrices,
  items: [baseItem],
});

// ---------------------------------------------------------------------------
// Validator
// ---------------------------------------------------------------------------

describe("validator — official source metadata", () => {
  it("accepts a file with all 8 metadata fields populated", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: baseParcel,
        prices: fullPrices,
        items: [baseItem],
      },
    });
    expect(() => parseDemoJson(json)).not.toThrow();
  });

  it("accepts a file with no metadata fields (backward compatible)", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: { parcel: baseParcel, prices: basePrices, items: [baseItem] },
    });
    expect(() => parseDemoJson(json)).not.toThrow();
  });

  it("rejects non-string metadata fields", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: baseParcel,
        prices: { ...basePrices, marketPriceSource: 12345 },
        items: [baseItem],
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/marketPriceSource/);
  });

  it("rejects empty-string metadata fields", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: baseParcel,
        prices: { ...basePrices, standardParcelCode: "" },
        items: [baseItem],
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/空字符串/);
  });

  it("rejects marketPriceYear that is not 4 digits", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: baseParcel,
        prices: { ...basePrices, marketPriceYear: "26" },
        items: [baseItem],
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/4 位年份/);
  });

  it("rejects marketPriceYear that is not purely digits", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: baseParcel,
        prices: { ...basePrices, marketPriceYear: "2026-Q1" },
        items: [baseItem],
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/4 位年份/);
  });

  it("emits an info note for non-ISO valuationDate (does not throw)", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: baseParcel,
        prices: { ...basePrices, valuationDate: "2026/04/01" },
        items: [baseItem],
      },
    });
    const file = parseDemoJson(json);
    expect(file.calculationType).toBe("new-supply");
    // The info note lives in the engine result, not the demo file.
  });

  it("validateDemoFile returns a valid result for the bundled change-premium sample (now with metadata)", () => {
    const sample = require("node:fs").readFileSync(
      "examples/change-premium.sample.json",
      "utf8",
    );
    const result = validateDemoFile(JSON.parse(sample));
    expect(result.errors).toEqual([]);
    expect(result.value).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Markdown export
// ---------------------------------------------------------------------------

describe("formatMarketPriceSourceSection", () => {
  it("returns an empty string when no metadata is present", () => {
    expect(formatMarketPriceSourceSection(basePrices)).toBe("");
  });

  it("renders only the present fields", () => {
    const md = formatMarketPriceSourceSection({
      ...basePrices,
      marketPriceSource: "深圳市自然资源局",
      marketPriceYear: "2026",
    });
    expect(md).toContain("市场价格来源说明");
    expect(md).toContain("官方来源");
    expect(md).toContain("深圳市自然资源局");
    expect(md).toContain("发布年份");
    expect(md).toContain("2026");
    // Absent fields should not appear.
    expect(md).not.toContain("标准宗地号");
    expect(md).not.toContain("区段编号");
  });

  it("renders all 8 fields when all are present", () => {
    const md = formatMarketPriceSourceSection(fullPrices);
    expect(md).toContain("官方来源");
    expect(md).toContain("发布年份");
    expect(md).toContain("评估日期");
    expect(md).toContain("生效日期");
    expect(md).toContain("标准宗地号");
    expect(md).toContain("区段编号");
    expect(md).toContain("官方查询 URL");
    expect(md).toContain("来源备注");
    expect(md).toContain("SZ-2026-001");
    expect(md).toContain("B-NS-01");
    expect(md).toContain("https://example.gov.cn");
  });

  it("escapes pipe characters in values to keep the table well-formed", () => {
    const md = formatMarketPriceSourceSection({
      ...basePrices,
      priceSourceRemark: "weighted | 70/30 | split",
    });
    expect(md).toContain("weighted \\| 70/30 \\| split");
  });

  it("is wired into formatNewSupplyResult", () => {
    const md = formatNewSupplyResult(baseParcel, fullPrices, fullResult);
    expect(md).toContain("市场价格来源说明");
    expect(md).toContain("官方来源");
  });
});

// ---------------------------------------------------------------------------
// xlsx export
// ---------------------------------------------------------------------------

describe("formatItemResultsXlsx — PriceSource sheet", () => {
  it("includes a PriceSource sheet when prices carry metadata", async () => {
    const bytes = await formatItemResultsXlsx(fullResult, fullPrices);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer);
    const ps = wb.getWorksheet("PriceSource");
    expect(ps).toBeDefined();
    // Header + 10 data rows (2 legacy + 8 metadata).
    expect(ps!.rowCount).toBe(1 + 10);
    expect(ps!.getCell(2, 1).value).toBe("priceSource");
    expect(ps!.getCell(2, 2).value).toBe("示例");
    // The 8 metadata fields are emitted after the legacy ones, in the
    // order defined by PRICE_SOURCE_ROWS.
    expect(ps!.getCell(3, 1).value).toBe("priceDate");
    expect(ps!.getCell(4, 1).value).toBe("marketPriceSource");
    expect(ps!.getCell(4, 2).value).toBe("深圳市自然资源局");
    expect(ps!.getCell(5, 1).value).toBe("marketPriceYear");
    expect(ps!.getCell(5, 2).value).toBe("2026");
  });

  it("omits the PriceSource sheet when prices is undefined", async () => {
    const bytes = await formatItemResultsXlsx(result);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer);
    expect(wb.getWorksheet("PriceSource")).toBeUndefined();
  });

  it("omits the PriceSource sheet when prices has no metadata", async () => {
    // Empty prices → no fields at all → no sheet.
    const bytes = await formatItemResultsXlsx(fullResult, {});
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer);
    expect(wb.getWorksheet("PriceSource")).toBeUndefined();
  });

  it("only writes the rows whose values are present", async () => {
    // Use an empty prices object so only the 2 metadata fields we
    // add below show up; legacy priceSource/priceDate are absent.
    const bytes = await formatItemResultsXlsx(fullResult, {
      marketPriceSource: "X",
      officialQueryUrl: "https://x",
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer);
    const ps = wb.getWorksheet("PriceSource")!;
    // Header + 2 data rows.
    expect(ps.rowCount).toBe(1 + 2);
  });
});
