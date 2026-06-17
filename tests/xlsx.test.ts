// Tests for the xlsx input/output layer.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";

import { parseNewSupplyXlsx } from "../src/demo/index.js";
import { formatItemResultsXlsx } from "../src/export/xlsx.js";
import {
  calculateNewSupplyLandPrice,
} from "../src/logic/index.js";
import type { BuildingItem } from "../src/types/building-item.js";
import type { MarketPriceSet } from "../src/types/market-price.js";
import type { Parcel } from "../src/types/parcel.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

// ---------------------------------------------------------------------------
// Round-trip via the on-disk sample
// ---------------------------------------------------------------------------

describe("parseNewSupplyXlsx — on-disk sample", () => {
  it("parses the bundled new-supply.template.xlsx", async () => {
    const path = resolve(repoRoot, "examples/new-supply.template.xlsx");
    const buffer = readFileSync(path);
    const result = await parseNewSupplyXlsx(new Uint8Array(buffer));
    expect(result.errors).toEqual([]);
    expect(result.value).not.toBeNull();
    if (result.value) {
      expect(result.value.calculationType).toBe("new-supply");
      expect(result.value.input.items.length).toBeGreaterThan(0);
    }
  });

  it("round-trips through the engine and produces the same totalLandPrice as the JSON source", async () => {
    const samplePath = resolve(repoRoot, "examples/new-supply.sample.json");
    const xlsxPath = resolve(repoRoot, "examples/new-supply.template.xlsx");

    const sample = JSON.parse(readFileSync(samplePath, "utf8"));
    const jsonResult = calculateNewSupplyLandPrice({
      parcel: sample.input.parcel,
      prices: sample.input.prices,
      items: sample.input.items,
    });
    const expectedTotal = jsonResult.totalLandPrice;

    const xlsxParsed = await parseNewSupplyXlsx(
      new Uint8Array(readFileSync(xlsxPath)),
    );
    expect(xlsxParsed.value).not.toBeNull();
    if (xlsxParsed.value) {
      const xlsxResult = calculateNewSupplyLandPrice({
        parcel: xlsxParsed.value.input.parcel,
        prices: xlsxParsed.value.input.prices,
        items: xlsxParsed.value.input.items,
      });
      expect(xlsxResult.totalLandPrice).toBe(expectedTotal);
    }
  });
});

// ---------------------------------------------------------------------------
// In-memory workbook with controlled content
// ---------------------------------------------------------------------------

async function buildWorkbook(
  parcel: Record<string, unknown>,
  prices: Record<string, unknown>,
  items: Array<Record<string, unknown>>,
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  const parcelSheet = wb.addWorksheet("PARCEL");
  parcelSheet.columns = [
    { header: "key", key: "k", width: 28 },
    { header: "value", key: "v", width: 32 },
  ];
  for (const [k, v] of Object.entries(parcel)) {
    parcelSheet.addRow({ k, v: v ?? "" });
  }
  parcelSheet.getRow(1).font = { bold: true };

  const pricesSheet = wb.addWorksheet("PRICES");
  pricesSheet.columns = [
    { header: "key", key: "k", width: 28 },
    { header: "value", key: "v", width: 18 },
  ];
  for (const [k, v] of Object.entries(prices)) {
    pricesSheet.addRow({ k, v: v ?? "" });
  }
  pricesSheet.getRow(1).font = { bold: true };

  const itemsColumns = [
    "id",
    "buildingType",
    "gfa",
    "landTermYears",
    "propertyCondition",
    "isGovernmentOwned",
    "isUnderground",
    "undergroundType",
    "commercialFloor",
    "isAffordableHousing",
    "affordableHousingType",
    "isIndustryOriented",
    "industryProjectType",
    "remark",
  ];
  const itemsSheet = wb.addWorksheet("ITEMS");
  itemsSheet.columns = itemsColumns.map((k) => ({
    header: k,
    key: k,
    width: 18,
  }));
  for (const item of items) {
    const row: Record<string, unknown> = {};
    for (const k of itemsColumns) {
      const v = item[k];
      row[k] = v === undefined || v === null ? "" : v;
    }
    itemsSheet.addRow(row);
  }
  itemsSheet.getRow(1).font = { bold: true };

  const buffer = await wb.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

const baseParcel = {
  projectName: "xlsx-test",
  landArea: 10000,
  supplyMethod: "招拍挂",
  calculationType: "新供应土地",
  calculationDate: "2026-06-17",
  mainLandUse: "工业",
  projectType: "普通项目",
  totalGfa: 20000,
};

const basePrices = {
  industrial: 3000,
  priceSource: "示例",
  priceDate: "2026-06-17",
};

const baseItem = {
  id: "i1",
  buildingType: "厂房",
  gfa: 20000,
  landTermYears: 30,
  propertyCondition: "不得转让",
  isGovernmentOwned: false,
  isUnderground: false,
};

describe("parseNewSupplyXlsx — happy paths", () => {
  it("parses a minimal valid workbook", async () => {
    const bytes = await buildWorkbook(baseParcel, basePrices, [baseItem]);
    const result = await parseNewSupplyXlsx(bytes);
    expect(result.errors).toEqual([]);
    expect(result.value).not.toBeNull();
    if (result.value) {
      expect(result.value.input.items.length).toBe(1);
    }
  });

  it("coerces true / false strings to booleans", async () => {
    const bytes = await buildWorkbook(
      baseParcel,
      basePrices,
      [{ ...baseItem, isGovernmentOwned: "true" }],
    );
    const result = await parseNewSupplyXlsx(bytes);
    expect(result.errors).toEqual([]);
    if (result.value) {
      const item = result.value.input.items[0] as { isGovernmentOwned: boolean };
      expect(item.isGovernmentOwned).toBe(true);
    }
  });

  it("coerces numeric strings to numbers", async () => {
    const bytes = await buildWorkbook(
      baseParcel,
      basePrices,
      [{ ...baseItem, gfa: "20000" }],
    );
    const result = await parseNewSupplyXlsx(bytes);
    expect(result.errors).toEqual([]);
    if (result.value) {
      const item = result.value.input.items[0] as { gfa: number };
      expect(item.gfa).toBe(20000);
    }
  });
});

describe("parseNewSupplyXlsx — error paths", () => {
  it("reports an error for invalid xlsx bytes", async () => {
    const result = await parseNewSupplyXlsx(new Uint8Array([1, 2, 3]));
    expect(result.value).toBeNull();
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("reports missing sheets", async () => {
    const wb = new ExcelJS.Workbook();
    const ps = wb.addWorksheet("PARCEL");
    ps.addRow(["key", "value"]);
    ps.addRow(["projectName", "x"]);
    const buffer = await wb.xlsx.writeBuffer();
    const result = await parseNewSupplyXlsx(new Uint8Array(buffer));
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field === "[PRICES]")).toBe(true);
    expect(result.errors.some((e) => e.field === "[ITEMS]")).toBe(true);
  });

  it("rejects invalid parcel enum values", async () => {
    const bytes = await buildWorkbook(
      { ...baseParcel, supplyMethod: "通过摇号" },
      basePrices,
      [baseItem],
    );
    const result = await parseNewSupplyXlsx(bytes);
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field.includes("supplyMethod"))).toBe(
      true,
    );
  });

  it("rejects non-positive item gfa", async () => {
    const bytes = await buildWorkbook(
      baseParcel,
      basePrices,
      [{ ...baseItem, gfa: 0 }],
    );
    const result = await parseNewSupplyXlsx(bytes);
    expect(result.value).toBeNull();
    expect(
      result.errors.some(
        (e) => e.field.includes("items") && e.field.endsWith("gfa"),
      ),
    ).toBe(true);
  });

  it("rejects duplicate keys in PARCEL", async () => {
    const wb = new ExcelJS.Workbook();
    const ps = wb.addWorksheet("PARCEL");
    ps.addRow(["key", "value"]);
    ps.addRow(["projectName", "a"]);
    ps.addRow(["projectName", "b"]);
    ps.addRow(["landArea", 1]);
    ps.addRow(["supplyMethod", "招拍挂"]);
    ps.addRow(["calculationType", "新供应土地"]);
    ps.addRow(["calculationDate", "2026-01-01"]);
    ps.addRow(["mainLandUse", "工业"]);
    ps.addRow(["projectType", "普通项目"]);
    ps.addRow(["totalGfa", 1]);
    const prs = wb.addWorksheet("PRICES");
    prs.addRow(["key", "value"]);
    prs.addRow(["industrial", 1]);
    const its = wb.addWorksheet("ITEMS");
    its.addRow(["id"]);
    its.addRow(["i1"]);
    const buf = await wb.xlsx.writeBuffer();
    const result = await parseNewSupplyXlsx(new Uint8Array(buf));
    expect(result.errors.some((e) => e.message.includes("重复定义"))).toBe(
      true,
    );
  });
});

// ---------------------------------------------------------------------------
// formatItemResultsXlsx
// ---------------------------------------------------------------------------

describe("formatItemResultsXlsx", () => {
  it("produces a workbook with Items, FactorChains, Summary sheets", async () => {
    const parcel: Parcel = {
      projectName: "p",
      landArea: 1,
      supplyMethod: "招拍挂",
      calculationType: "新供应土地",
      calculationDate: "2026-06-17",
      mainLandUse: "工业",
      projectType: "普通项目",
      totalGfa: 1,
    };
    const prices: MarketPriceSet = { industrial: 3000 };
    const items: BuildingItem[] = [
      {
        id: "i1",
        buildingType: "厂房",
        gfa: 1000,
        landTermYears: 30,
        propertyCondition: "不得转让",
        isGovernmentOwned: false,
        isUnderground: false,
      },
    ];
    const result = calculateNewSupplyLandPrice({ parcel, prices, items });
    const bytes = await formatItemResultsXlsx(result);
    expect(bytes.byteLength).toBeGreaterThan(0);

    // Re-open the produced workbook to verify structure.
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer);
    expect(wb.getWorksheet("Items")).toBeDefined();
    expect(wb.getWorksheet("FactorChains")).toBeDefined();
    expect(wb.getWorksheet("Summary")).toBeDefined();

    const itemsSheet = wb.getWorksheet("Items")!;
    expect(itemsSheet.rowCount).toBe(2); // header + 1 data row

    const factorSheet = wb.getWorksheet("FactorChains")!;
    // 11 factors × 1 item + 1 header = 12 rows
    expect(factorSheet.rowCount).toBe(12);

    const summarySheet = wb.getWorksheet("Summary")!;
    // 5 totals + 1 header = 6 rows
    expect(summarySheet.rowCount).toBe(6);
  });
});