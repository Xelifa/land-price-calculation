// Tests for batch JSON demo-input validation and the batch export.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  formatBatchResult,
  formatBatchSummary,
  formatBatchCase,
  type BatchCaseOutput,
} from "../src/export/batch.js";
import {
  calculateChangePremium,
  calculateNewSupplyLandPrice,
} from "../src/logic/index.js";
import {
  loadDemoFile,
  parseDemoJson,
  validateDemoFile,
} from "../src/demo/index.js";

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
  priceSource: "示例",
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

const ns = {
  calculationType: "new-supply" as const,
  input: { parcel: validParcel, prices: validPrices, items: [validItem] },
};

const cp = {
  calculationType: "change-premium" as const,
  input: {
    parcelBefore: validParcel,
    parcelAfter: validParcel,
    prices: validPrices,
    itemsBefore: [validItem],
    itemsAfter: [validItem],
  },
};

// ---------------------------------------------------------------------------
// valid batch
// ---------------------------------------------------------------------------

describe("batch — valid input", () => {
  it("accepts a batch with one new-supply case", () => {
    const file = parseDemoJson(
      JSON.stringify({ calculationType: "batch", items: [{ title: "ok", ...ns }] }),
    );
    expect(file.calculationType).toBe("batch");
    if (file.calculationType === "batch") {
      expect(file.items.length).toBe(1);
      expect(file.items[0].title).toBe("ok");
      expect(file.items[0].file.calculationType).toBe("new-supply");
    }
  });

  it("accepts a batch with mixed new-supply + change-premium", () => {
    const file = parseDemoJson(
      JSON.stringify({
        calculationType: "batch",
        items: [{ title: "ns", ...ns }, { title: "cp", ...cp }],
      }),
    );
    expect(file.calculationType).toBe("batch");
    if (file.calculationType === "batch") {
      expect(file.items.length).toBe(2);
      expect(file.items[0].file.calculationType).toBe("new-supply");
      expect(file.items[1].file.calculationType).toBe("change-premium");
    }
  });

  it("accepts the on-disk examples/batch.sample.json", () => {
    const path = resolve(repoRoot, "examples/batch.sample.json");
    const file = loadDemoFile(path);
    expect(file.calculationType).toBe("batch");
    if (file.calculationType === "batch") {
      expect(file.items.length).toBe(3);
    }
  });

  it("items without title are allowed (undefined)", () => {
    const file = parseDemoJson(
      JSON.stringify({ calculationType: "batch", items: [ns] }),
    );
    expect(file.calculationType).toBe("batch");
    if (file.calculationType === "batch") {
      expect(file.items[0].title).toBeUndefined();
    }
  });
});

// ---------------------------------------------------------------------------
// invalid batch item (partial-success behaviour)
// ---------------------------------------------------------------------------

describe("batch — invalid input", () => {
  it("validateDemoFile returns partial batch when some items fail", () => {
    const result = validateDemoFile({
      calculationType: "batch",
      items: [
        ns, // valid
        { calculationType: "new-supply", input: { parcel: {}, prices: {}, items: [] } }, // invalid
      ],
    });
    // Top-level shape is fine; the bad item is reported in itemResults.
    expect("itemResults" in result).toBe(true);
    if ("itemResults" in result && result.value) {
      expect(result.value.calculationType).toBe("batch");
      expect(result.value.items.length).toBe(1); // only the good one
      expect(result.itemResults.length).toBe(2);
      expect(result.itemResults[0].value).not.toBeNull();
      expect(result.itemResults[1].value).toBeNull();
      expect(result.itemResults[1].errors.length).toBeGreaterThan(0);
    }
  });

  it("validateDemoFile rejects empty items array", () => {
    const result = validateDemoFile({ calculationType: "batch", items: [] });
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field === "items")).toBe(true);
  });

  it("validateDemoFile rejects missing items", () => {
    const result = validateDemoFile({ calculationType: "batch" });
    expect(result.value).toBeNull();
    expect(result.errors.some((e) => e.field === "items")).toBe(true);
  });

  it("validateDemoFile rejects item with unknown calculationType", () => {
    const result = validateDemoFile({
      calculationType: "batch",
      items: [{ calculationType: "wat" }],
    });
    expect("itemResults" in result).toBe(true);
    if ("itemResults" in result) {
      expect(result.itemResults[0].value).toBeNull();
      expect(
        result.itemResults[0].errors.some((e) =>
          e.field.endsWith("calculationType"),
        ),
      ).toBe(true);
    }
  });

  it("validateDemoFile rejects item missing calculationType", () => {
    const result = validateDemoFile({
      calculationType: "batch",
      items: [{ title: "no-ct" }],
    });
    expect("itemResults" in result).toBe(true);
    if ("itemResults" in result) {
      expect(result.itemResults[0].value).toBeNull();
      expect(result.itemResults[0].errors[0].message).toMatch(
        /calculationType 必填/,
      );
    }
  });

  it("validateDemoFile prefixes per-item errors with items[N]", () => {
    const result = validateDemoFile({
      calculationType: "batch",
      items: [
        { calculationType: "new-supply", input: { parcel: {}, prices: {}, items: [] } },
      ],
    });
    if ("itemResults" in result) {
      const errors = result.itemResults[0].errors;
      expect(errors.every((e) => e.field.startsWith("items[0]"))).toBe(true);
    }
  });

  it("parseDemoJson throws when ALL items are invalid (strict mode)", () => {
    expect(() =>
      parseDemoJson(
        JSON.stringify({
          calculationType: "batch",
          items: [{ calculationType: "wat" }, { calculationType: "wat" }],
        }),
      ),
    ).toThrow(/items\[0\]/);
  });
});

// ---------------------------------------------------------------------------
// Markdown output
// ---------------------------------------------------------------------------

describe("batch — Markdown output", () => {
  it("formatBatchResult includes summary, per-case sections, and per-case messages", () => {
    const cases: BatchCaseOutput[] = [
      {
        index: 0,
        title: "ns-ok",
        calculationType: "new-supply",
        result: calculateNewSupplyLandPrice({
          parcel: validParcel,
          prices: validPrices,
          items: [validItem],
        }),
        validationMessages: [],
        newSupply: { parcel: validParcel, prices: validPrices },
      },
      {
        index: 1,
        title: "cp-ok",
        calculationType: "change-premium",
        result: calculateChangePremium(cp.input),
        validationMessages: [],
        changePremium: { projectName: "测试宗地" },
      },
      {
        index: 2,
        title: "bad",
        calculationType: "unknown",
        result: null,
        validationMessages: [
          { level: "error", field: "items[2].input", message: "缺少 input" },
        ],
      },
    ];
    const md = formatBatchResult(cases);
    expect(md).toContain("# 批量地价测算报告");
    expect(md).toContain("## 批量测算汇总");
    expect(md).toContain("ns-ok");
    expect(md).toContain("cp-ok");
    expect(md).toContain("bad");
    expect(md).toContain("❌ 失败");
    expect(md).toContain("缺少 input");
    expect(md).toContain("## 案例 1：ns-ok");
    expect(md).toContain("## 案例 3：bad");
  });

  it("formatBatchSummary counts valid/invalid cases and totals", () => {
    const cases: BatchCaseOutput[] = [
      {
        index: 0,
        title: "a",
        calculationType: "new-supply",
        result: {
          itemResults: [],
          totalLandPrice: 1000,
          totalChargeableGfa: 0,
          averageFloorLandPrice: 0,
          validationMessages: [],
        },
        validationMessages: [],
        newSupply: { parcel: validParcel, prices: validPrices },
      },
      {
        index: 1,
        title: "b",
        calculationType: "change-premium",
        result: {
          beforeResult: {
            itemResults: [],
            totalLandPrice: 200,
            totalChargeableGfa: 0,
            averageFloorLandPrice: 0,
            validationMessages: [],
          },
          afterResult: {
            itemResults: [],
            totalLandPrice: 800,
            totalChargeableGfa: 0,
            averageFloorLandPrice: 0,
            validationMessages: [],
          },
          difference: 600,
          premium: 600,
        },
        validationMessages: [],
        changePremium: { projectName: "b" },
      },
    ];
    const md = formatBatchSummary(cases);
    expect(md).toContain("1000");
    expect(md).toContain("600");
    expect(md).toContain("累计宗地地价");
    expect(md).toContain("累计应补缴地价");
  });

  it("formatBatchCase for a valid new-supply case embeds the full new-supply report", () => {
    const result = calculateNewSupplyLandPrice({
      parcel: validParcel,
      prices: validPrices,
      items: [validItem],
    });
    const md = formatBatchCase(
      {
        index: 0,
        title: "ns",
        calculationType: "new-supply",
        result,
        validationMessages: [],
        newSupply: { parcel: validParcel, prices: validPrices },
      },
      0,
    );
    expect(md).toContain("## 案例 1：ns");
    expect(md).toContain("新供应土地");
    expect(md).toContain("## 一、宗地基础信息");
  });

  it("formatBatchCase for a failed case shows the validation table", () => {
    const md = formatBatchCase(
      {
        index: 4,
        title: "broken",
        calculationType: "unknown",
        result: null,
        validationMessages: [
          { level: "error", field: "items[4].gfa", message: "gfa 必填" },
        ],
      },
      4,
    );
    expect(md).toContain("## 案例 5：broken");
    expect(md).toContain("校验失败");
    expect(md).toContain("gfa 必填");
  });
});
