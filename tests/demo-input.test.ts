// Tests for the demo input loader / parser.

import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import {
  DemoInputError,
  loadDemoFile,
  parseDemoJson,
} from "../src/demo/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");

describe("parseDemoJson", () => {
  const validParcel = {
    projectName: "测试宗地",
    landArea: 10000,
    supplyMethod: "招拍挂",
    calculationType: "新供应土地",
    calculationDate: "2026-06-17",
    mainLandUse: "工业",
    projectType: "普通项目",
    totalGfa: 20000,
  };
  const validItem = {
    id: "i1",
    buildingType: "厂房",
    gfa: 10000,
    landTermYears: 30,
    propertyCondition: "不得转让",
    isGovernmentOwned: false,
    isUnderground: false,
  };

  it("parses a new-supply file", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: {
        parcel: validParcel,
        prices: { industrial: 3000 },
        items: [validItem],
      },
    });
    const parsed = parseDemoJson(json);
    expect(parsed.calculationType).toBe("new-supply");
  });

  it("parses a change-premium file", () => {
    const json = JSON.stringify({
      calculationType: "change-premium",
      input: {
        parcelBefore: validParcel,
        parcelAfter: validParcel,
        prices: { industrial: 3000 },
        itemsBefore: [validItem],
        itemsAfter: [validItem],
      },
    });
    const parsed = parseDemoJson(json);
    expect(parsed.calculationType).toBe("change-premium");
  });

  it("rejects unknown calculationType", () => {
    const json = JSON.stringify({ calculationType: "wat", input: {} });
    expect(() => parseDemoJson(json)).toThrow(DemoInputError);
  });

  it("rejects non-object top level", () => {
    expect(() => parseDemoJson("[]")).toThrow(DemoInputError);
    expect(() => parseDemoJson("null")).toThrow(DemoInputError);
  });

  it("rejects malformed JSON", () => {
    expect(() => parseDemoJson("{not json}")).toThrow(DemoInputError);
  });

  it("rejects new-supply without input object", () => {
    const json = JSON.stringify({ calculationType: "new-supply" });
    expect(() => parseDemoJson(json)).toThrow(DemoInputError);
    expect(() => parseDemoJson(json)).toThrow(/new-supply 必须包含 input/);
  });

  it("rejects new-supply with empty parcel", () => {
    const json = JSON.stringify({
      calculationType: "new-supply",
      input: { parcel: {}, prices: {}, items: [] },
    });
    expect(() => parseDemoJson(json)).toThrow(DemoInputError);
    expect(() => parseDemoJson(json)).toThrow(/projectName/);
  });
});

describe("loadDemoFile", () => {
  it("loads the bundled new-supply sample", () => {
    const path = resolve(repoRoot, "examples/new-supply.sample.json");
    expect(existsSync(path)).toBe(true);
    const file = loadDemoFile(path);
    expect(file.calculationType).toBe("new-supply");
    if (file.calculationType === "new-supply") {
      expect(file.input.items.length).toBeGreaterThan(0);
    }
  });

  it("loads the bundled change-premium sample", () => {
    const path = resolve(repoRoot, "examples/change-premium.sample.json");
    expect(existsSync(path)).toBe(true);
    const file = loadDemoFile(path);
    expect(file.calculationType).toBe("change-premium");
    if (file.calculationType === "change-premium") {
      expect(file.input.itemsBefore.length).toBeGreaterThan(0);
      expect(file.input.itemsAfter.length).toBeGreaterThan(0);
    }
  });

  it("throws DemoInputError for missing file", () => {
    expect(() =>
      loadDemoFile(resolve(repoRoot, "examples/does-not-exist.json")),
    ).toThrow(DemoInputError);
  });
});
