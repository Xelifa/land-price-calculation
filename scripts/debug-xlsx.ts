import { formatItemResultsXlsx } from "../src/export/xlsx.js";
import { calculateNewSupplyLandPrice } from "../src/logic/index.js";
import ExcelJS from "exceljs";

const result = calculateNewSupplyLandPrice({
  parcel: {
    projectName: "p", landArea: 1, supplyMethod: "招拍挂",
    calculationType: "新供应土地", calculationDate: "2026-06-17",
    mainLandUse: "工业", projectType: "普通项目", totalGfa: 1,
  },
  prices: {
    industrial: 3000,
    marketPriceSource: "X",
    officialQueryUrl: "https://x",
  },
  items: [{
    id: "i1", buildingType: "厂房", gfa: 1, landTermYears: 30,
    propertyCondition: "不得转让", isGovernmentOwned: false, isUnderground: false,
  }],
});

const bytes = await formatItemResultsXlsx(result, {
  industrial: 3000,
  marketPriceSource: "X",
  officialQueryUrl: "https://x",
});
const wb = new ExcelJS.Workbook();
await wb.xlsx.load(bytes.slice().buffer);
const ps = wb.getWorksheet("PriceSource")!;
console.log("rowCount:", ps.rowCount);
console.log("actualRowCount:", ps.actualRowCount);
for (let i = 1; i <= ps.rowCount; i++) {
  console.log(i, JSON.stringify({k: ps.getCell(i, 1).value, v: ps.getCell(i, 2).value}));
}
