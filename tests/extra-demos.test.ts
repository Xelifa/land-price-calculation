// Tests for the new top-level demo kinds:
//   - excess-gfa
//   - temporary-use
//   - short-term-lease
//   - lease-rent
//   - capacity-increase
//
// Covers:
//   - valid JSON parses to the expected shape
//   - invalid JSON reports meaningful errors
//   - Markdown export contains the key sections
//   - runner dispatches to the correct engine

import { describe, it, expect } from "vitest";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { loadDemoFile, parseDemoJson, validateDemoFile } from "../src/demo/index.js";
import {
  formatCapacityIncreaseResult,
  formatExcessGfaResult,
  formatLeaseRentResult,
  formatTemporaryUseResult,
} from "../src/export/markdown.js";
import {
  calculateExcessGfaPremium,
  calculateKeyIndustrialLeaseAnnualRent,
  calculateChangePremiumWithCapacityIncrease,
  calculateTemporaryUseFee,
} from "../src/logic/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

// ---------------------------------------------------------------------------
// valid JSON parses
// ---------------------------------------------------------------------------

describe("valid new top-level kinds", () => {
  it("excess-gfa sample parses", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/excess-gfa.sample.json"),
    );
    expect(file.calculationType).toBe("excess-gfa");
    if (file.calculationType === "excess-gfa") {
      expect(file.input.planningConfirmed).toBe(true);
    }
  });

  it("temporary-use sample parses", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/temporary-use.sample.json"),
    );
    expect(file.calculationType).toBe("temporary-use");
    if (file.calculationType === "temporary-use") {
      expect(file.input.landTermYears).toBe(3);
      expect(file.input.temporaryUserType).toBe("普通");
    }
  });

  it("short-term-lease sample parses", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/short-term-lease.sample.json"),
    );
    expect(file.calculationType).toBe("short-term-lease");
  });

  it("lease-rent sample parses", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/lease-rent.sample.json"),
    );
    expect(file.calculationType).toBe("lease-rent");
  });

  it("capacity-increase sample parses", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/capacity-increase.sample.json"),
    );
    expect(file.calculationType).toBe("capacity-increase");
    if (file.calculationType === "capacity-increase") {
      expect(file.input.mainIndustrialLandType).toBe("M0");
    }
  });
});

// ---------------------------------------------------------------------------
// invalid shapes
// ---------------------------------------------------------------------------

describe("invalid shapes", () => {
  it("excess-gfa rejects missing planningConfirmed", () => {
    const json = JSON.stringify({
      calculationType: "excess-gfa",
      input: {
        parcelBefore: {},
        parcelAfter: {},
        prices: {},
        itemsBefore: [],
        itemsAfter: [],
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/planningConfirmed/);
  });

  it("temporary-use rejects missing landTermYears", () => {
    const json = JSON.stringify({
      calculationType: "temporary-use",
      input: {
        parcel: {},
        prices: {},
        items: [],
        temporaryUserType: "普通",
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/landTermYears/);
  });

  it("temporary-use rejects invalid temporaryUserType", () => {
    const json = JSON.stringify({
      calculationType: "temporary-use",
      input: {
        parcel: {},
        prices: {},
        items: [],
        landTermYears: 3,
        temporaryUserType: "民营公司",
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/temporaryUserType/);
  });

  it("capacity-increase rejects missing mainIndustrialLandType", () => {
    const json = JSON.stringify({
      calculationType: "capacity-increase",
      input: {
        parcelBefore: {},
        parcelAfter: {},
        prices: {},
        itemsBefore: [],
        itemsAfter: [],
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/mainIndustrialLandType/);
  });

  it("capacity-increase rejects invalid mainIndustrialLandType", () => {
    const json = JSON.stringify({
      calculationType: "capacity-increase",
      input: {
        parcelBefore: {},
        parcelAfter: {},
        prices: {},
        itemsBefore: [],
        itemsAfter: [],
        mainIndustrialLandType: "M2",
      },
    });
    expect(() => parseDemoJson(json)).toThrow(/mainIndustrialLandType/);
  });

  it("validateDemoFile returns errors for unknown top-level kind", () => {
    const result = validateDemoFile({ calculationType: "wat" });
    expect(result.value).toBeNull();
    expect(
      result.errors.some((e) => e.message.includes("calculationType 必须是")),
    ).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Markdown output
// ---------------------------------------------------------------------------

describe("Markdown output for new kinds", () => {
  it("formatExcessGfaResult contains the 130% section", () => {
    const result = calculateExcessGfaPremium({
      parcelBefore: {
        projectName: "p",
        landArea: 1,
        supplyMethod: "招拍挂",
        calculationType: "竣工超面积",
        calculationDate: "2026-06-17",
        mainLandUse: "工业",
        projectType: "普通项目",
        totalGfa: 1,
      },
      parcelAfter: {
        projectName: "p",
        landArea: 1,
        supplyMethod: "招拍挂",
        calculationType: "竣工超面积",
        calculationDate: "2026-06-17",
        mainLandUse: "工业",
        projectType: "普通项目",
        totalGfa: 2,
      },
      prices: { industrial: 3000 },
      itemsBefore: [
        {
          id: "i1",
          buildingType: "厂房",
          gfa: 1,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
        },
      ],
      itemsAfter: [
        {
          id: "i1",
          buildingType: "厂房",
          gfa: 2,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
        },
      ],
      planningConfirmed: true,
    });
    const md = formatExcessGfaResult(result);
    expect(md).toContain("# 竣工超面积测算结果");
    expect(md).toContain("130%");
    expect(md).toContain("竣工超面积应补缴地价（× 130%）");
  });

  it("formatTemporaryUseResult contains the total fee section", () => {
    const result = calculateTemporaryUseFee({
      parcel: {
        projectName: "p",
        landArea: 1,
        supplyMethod: "其他",
        calculationType: "临时用地使用费",
        calculationDate: "2026-06-17",
        mainLandUse: "工业",
        projectType: "普通项目",
        totalGfa: 1,
      },
      prices: { industrial: 3000 },
      items: [
        {
          id: "i1",
          buildingType: "厂房",
          gfa: 1,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
        },
      ],
      landTermYears: 3,
      temporaryUserType: "普通",
    });
    const md = formatTemporaryUseResult(result, "p", "临时用地使用费");
    expect(md).toContain("# 临时用地使用费测算结果");
    expect(md).toContain("应付临时用地使用费");
  });

  it("formatLeaseRentResult contains the 3% annual rent section", () => {
    const result = calculateKeyIndustrialLeaseAnnualRent({
      parcel: {
        projectName: "p",
        landArea: 1,
        supplyMethod: "租赁",
        calculationType: "租赁用地年租金",
        calculationDate: "2026-06-17",
        mainLandUse: "工业",
        projectType: "重点产业项目",
        totalGfa: 1,
      },
      prices: { industrial: 3000 },
      items: [
        {
          id: "i1",
          buildingType: "厂房",
          gfa: 1,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
          isIndustryOriented: true,
          industryProjectType: "重点产业项目-联合申请",
        },
      ],
    });
    const md = formatLeaseRentResult(result);
    expect(md).toContain("# 重点产业项目租赁用地年租金测算结果");
    expect(md).toContain("年租金（× 3%）");
  });

  it("formatCapacityIncreaseResult contains the per-item scaling table", () => {
    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore: {
        projectName: "p",
        landArea: 1,
        supplyMethod: "招拍挂",
        calculationType: "变更补缴",
        calculationDate: "2026-06-17",
        mainLandUse: "工业",
        projectType: "普通项目",
        totalGfa: 1,
      },
      parcelAfter: {
        projectName: "p",
        landArea: 1,
        supplyMethod: "招拍挂",
        calculationType: "变更补缴",
        calculationDate: "2026-06-17",
        mainLandUse: "工业",
        projectType: "普通项目",
        totalGfa: 2,
        mainIndustrialLandType: "M0",
      },
      prices: { industrial: 3000 },
      itemsBefore: [
        {
          id: "i1",
          buildingType: "厂房",
          gfa: 1,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
        },
      ],
      itemsAfter: [
        {
          id: "i1",
          buildingType: "厂房",
          gfa: 1,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
        },
        {
          id: "added",
          buildingType: "厂房",
          gfa: 1,
          landTermYears: 30,
          propertyCondition: "不得转让",
          isGovernmentOwned: false,
          isUnderground: false,
          isCapacityIncrease: true,
          isSupportingFacility: true,
          supportingFacilityType: "工业厂房",
        },
      ],
    });
    const md = formatCapacityIncreaseResult(result);
    expect(md).toContain("# 产业用地提高容积测算结果");
    expect(md).toContain("底层应补地价");
    expect(md).toContain("调整后应补地价");
    expect(md).toContain("容积提高应补地价合计");
  });
});

// ---------------------------------------------------------------------------
// Dispatch (parseDemoJson -> engine result types)
// ---------------------------------------------------------------------------

describe("dispatch — parseDemoJson returns the right discriminated type", () => {
  it("excess-gfa path produces an ExcessGfaResult-shaped object", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/excess-gfa.sample.json"),
    );
    if (file.calculationType !== "excess-gfa") throw new Error("wrong kind");
    const result = calculateExcessGfaPremium(file.input);
    expect(result.excessGfaPremium).toBe(result.base.premium * 1.3);
  });

  it("capacity-increase path produces an IndustrialCapacityIncreaseResult", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/capacity-increase.sample.json"),
    );
    if (file.calculationType !== "capacity-increase") throw new Error("wrong kind");
    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore: file.input.parcelBefore,
      parcelAfter: file.input.parcelAfter,
      prices: file.input.prices,
      itemsBefore: file.input.itemsBefore,
      itemsAfter: file.input.itemsAfter,
    });
    // M0 + 配套商业 100% + 辅助设施 0% on a capacity-increase item.
    expect(result.capacityIncreasePremium).toBeGreaterThan(0);
    expect(result.itemResults.find((r) => r.itemId === "support-cap")?.adjustedPremium).toBe(0);
  });

  it("lease-rent path produces a KeyIndustrialLeaseAnnualRentResult", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/lease-rent.sample.json"),
    );
    if (file.calculationType !== "lease-rent") throw new Error("wrong kind");
    const result = calculateKeyIndustrialLeaseAnnualRent(file.input);
    expect(result.annualRent).toBeCloseTo(result.twentyYearLandPrice * 0.03, 6);
  });

  it("temporary-use path produces a TemporaryUseFeeResult", () => {
    const file = loadDemoFile(
      resolve(repoRoot, "examples/temporary-use.sample.json"),
    );
    if (file.calculationType !== "temporary-use") throw new Error("wrong kind");
    const result = calculateTemporaryUseFee(file.input);
    expect(result.totalFee).toBeGreaterThan(0);
  });
});