// Build examples/new-supply.template.xlsx from
// examples/new-supply.sample.json. Run with `npx tsx scripts/build-xlsx-sample.ts`.
// This file is a build helper — it does NOT ship with the engine; it just
// produces the sample workbook committed to the repo.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
  const repoRoot = resolve(__dirname, "..");
  const sourcePath = resolve(repoRoot, "examples/new-supply.sample.json");
  const outPath = resolve(repoRoot, "examples/new-supply.template.xlsx");

  const sourceRaw = readFileSync(sourcePath, "utf8");
  const source = JSON.parse(sourceRaw);
  if (source.calculationType !== "new-supply") {
    throw new Error(
      `Expected new-supply source; got ${source.calculationType}`,
    );
  }
  const { parcel, prices, items } = source.input;

  const wb = new ExcelJS.Workbook();
  wb.creator = "shenzhen-land-price-calculation";
  wb.created = new Date();

  // PARCEL sheet
  const parcelSheet = wb.addWorksheet("PARCEL");
  parcelSheet.columns = [
    { header: "key", key: "k", width: 28 },
    { header: "value", key: "v", width: 32 },
  ];
  for (const [k, v] of Object.entries(parcel)) {
    if (k === "remark") continue;
    parcelSheet.addRow({ k, v: v ?? "" });
  }
  parcelSheet.getRow(1).font = { bold: true };

  // PRICES sheet
  const pricesSheet = wb.addWorksheet("PRICES");
  pricesSheet.columns = [
    { header: "key", key: "k", width: 28 },
    { header: "value", key: "v", width: 18 },
  ];
  for (const [k, v] of Object.entries(prices)) {
    pricesSheet.addRow({ k, v: v ?? "" });
  }
  pricesSheet.getRow(1).font = { bold: true };

  // ITEMS sheet — extract a fixed column list
  const itemColumns = [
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
  itemsSheet.columns = itemColumns.map((k) => ({
    header: k,
    key: k,
    width: 18,
  }));
  for (const item of items) {
    const row: Record<string, unknown> = {};
    for (const k of itemColumns) {
      const v = (item as Record<string, unknown>)[k];
      row[k] = v === undefined || v === null ? "" : v;
    }
    itemsSheet.addRow(row);
  }
  itemsSheet.getRow(1).font = { bold: true };

  const buffer = await wb.xlsx.writeBuffer();
  writeFileSync(outPath, new Uint8Array(buffer));
  console.log(`Wrote ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
