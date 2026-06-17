// CLI demo runner.
//
// Usage:
//   tsx src/demo/runner.ts <path-to-json-or-csv> [--out <out>]
//
// The runner detects the input kind by file extension:
//   - `.csv`   — new-supply CSV template (parses → engine → CSV output)
//   - `.json`  — new-supply / change-premium / batch JSON (Markdown output)
//
// For CSV inputs, `--out` is the path for the CSV export; without it
// the CSV is written to stdout. For JSON inputs, `--out` is the path
// for the Markdown report; without it Markdown is written to stdout.

import { writeFileSync, readFileSync } from "node:fs";
import { resolve, extname } from "node:path";

import { calculateChangePremium } from "../logic/change-premium.js";
import { calculateChangePremiumWithCapacityIncrease } from "../logic/capacity-increase.js";
import { calculateExcessGfaPremium } from "../logic/excess-gfa.js";
import { calculateKeyIndustrialLeaseAnnualRent } from "../logic/lease-rent.js";
import { calculateNewSupplyLandPrice } from "../logic/new-supply.js";
import { calculateTemporaryUseFee } from "../logic/temporary-use.js";
import type { ChangePremiumResult } from "../types/change-premium.js";
import type { CalculationResult } from "../types/calculation-result.js";

import {
  formatBatchResult,
  type BatchCaseOutput,
} from "../export/batch.js";
import {
  formatCapacityIncreaseResult,
  formatChangePremiumResult,
  formatExcessGfaResult,
  formatLeaseRentResult,
  formatNewSupplyResult,
  formatTemporaryUseResult,
} from "../export/markdown.js";
import { formatItemResultsCsv } from "../export/csv.js";
import { formatItemResultsXlsx } from "../export/xlsx.js";

import { DemoInputError } from "./input.js";
import { loadDemoFile } from "./load-node.js";
import {
  validateDemoFile,
  type BatchItemResult,
} from "./validate.js";
import { parseNewSupplyCsv } from "./csv-input.js";
import { parseNewSupplyXlsx } from "./xlsx-input.js";

interface CliArgs {
  readonly inputPath: string;
  readonly outPath: string | undefined;
}

function parseArgs(argv: readonly string[]): CliArgs {
  if (argv.length < 1) {
    throw new DemoInputError(
      "缺少输入文件。用法：tsx src/demo/runner.ts <path-to-json> [--out <out.md>]",
    );
  }
  const [inputPath, ...rest] = argv;
  let outPath: string | undefined;
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--out" || arg === "-o") {
      const next = rest[i + 1];
      if (!next) {
        throw new DemoInputError("--out 需要指定输出文件路径。");
      }
      outPath = next;
      i++;
    } else {
      throw new DemoInputError(`无法识别的参数：${arg}`);
    }
  }
  return { inputPath, outPath };
}

export function runDemo(argv: readonly string[]): number {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (err) {
    process.stderr.write(formatError(err) + "\n");
    return 2;
  }

  const ext = extname(args.inputPath).toLowerCase();
  if (ext === ".xlsx") {
    // xlsx is async; bridge by triggering a deferred call and
    // returning a placeholder. The bootstrap (see bottom of file)
    // awaits `runDemoAsync` for the xlsx case instead.
    runDemoAsync(argv);
    return 0;
  }
  return runDemoSync(args);
}

function runDemoSync(args: CliArgs): number {
  const ext = extname(args.inputPath).toLowerCase();
  if (ext === ".csv") {
    return runCsv(args);
  }
  return runJson(args);
}

async function runDemoAsync(argv: readonly string[]): Promise<number> {
  let args: CliArgs;
  try {
    args = parseArgs(argv);
  } catch (err) {
    process.stderr.write(formatError(err) + "\n");
    return 2;
  }
  const ext = extname(args.inputPath).toLowerCase();
  if (ext === ".xlsx") {
    return runXlsx(args);
  }
  return runDemoSync(args);
}

function runJson(args: CliArgs): number {
  // Read once, then route by `calculationType`. Batch handling
  // re-validates per-item so we can produce partial-success output.
  let raw: string;
  try {
    raw = readFileSync(args.inputPath, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    process.stderr.write(
      formatError(new DemoInputError(`无法读取示例文件 ${args.inputPath}: ${reason}`)) +
        "\n",
    );
    return 2;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    process.stderr.write(
      formatError(new DemoInputError(`无法解析 JSON (${args.inputPath}): ${reason}`)) +
        "\n",
    );
    return 2;
  }

  const validated = validateDemoFile(parsed);
  if (validated.errors.length > 0 && validated.value === null) {
    process.stderr.write(formatTopLevelErrors(args.inputPath, validated.errors) + "\n");
    return 2;
  }

  if (
    validated.value &&
    validated.value.calculationType === "batch" &&
    "itemResults" in validated
  ) {
    return runBatch(
      args,
      validated.value,
      (validated as { itemResults: BatchItemResult[] }).itemResults,
    );
  }

  // For single-shot inputs we still go through loadDemoFile / parseDemoJson
  // so we keep the existing strict contract: any validation error throws.
  let file;
  try {
    file = loadDemoFile(args.inputPath);
  } catch (err) {
    process.stderr.write(formatError(err) + "\n");
    return 2;
  }

  if (file.calculationType === "new-supply") {
    const { parcel, prices, items } = file.input;
    const result = calculateNewSupplyLandPrice({ parcel, prices, items });
    const md = formatNewSupplyResult(parcel, prices, result);
    writeReport(md, args.outPath);
    process.stderr.write(
      `[demo] new-supply: totalLandPrice=${result.totalLandPrice}, ` +
        `items=${result.itemResults.length}, ` +
        `messages=${result.validationMessages.length}\n`,
    );
    return 0;
  }

  if (file.calculationType === "change-premium") {
    const result = calculateChangePremium(file.input);
    const md = formatChangePremiumResult(
      result,
      file.input.parcelBefore.projectName,
    );
    writeReport(md, args.outPath);
    process.stderr.write(
      `[demo] change-premium: before=${result.beforeResult.totalLandPrice}, ` +
        `after=${result.afterResult.totalLandPrice}, ` +
        `premium=${result.premium}\n`,
    );
    return 0;
  }

  if (file.calculationType === "excess-gfa") {
    const result = calculateExcessGfaPremium(file.input);
    const md = formatExcessGfaResult(result);
    writeReport(md, args.outPath);
    process.stderr.write(
      `[demo] excess-gfa: base.premium=${result.base.premium}, ` +
        `excessGfaPremium=${result.excessGfaPremium}, ` +
        `planningConfirmed=${file.input.planningConfirmed}\n`,
    );
    return 0;
  }

  if (
    file.calculationType === "temporary-use" ||
    file.calculationType === "short-term-lease"
  ) {
    const result = calculateTemporaryUseFee(file.input);
    const label =
      file.calculationType === "short-term-lease"
        ? "短期租赁"
        : "临时用地使用费";
    const md = formatTemporaryUseResult(
      result,
      file.input.parcel.projectName,
      label,
    );
    writeReport(md, args.outPath);
    process.stderr.write(
      `[demo] ${file.calculationType}: totalFee=${result.totalFee}, ` +
        `userType=${file.input.temporaryUserType}, ` +
        `landTermYears=${file.input.landTermYears}\n`,
    );
    return 0;
  }

  if (file.calculationType === "lease-rent") {
    const result = calculateKeyIndustrialLeaseAnnualRent(file.input);
    const md = formatLeaseRentResult(result);
    writeReport(md, args.outPath);
    process.stderr.write(
      `[demo] lease-rent: twentyYearLandPrice=${result.twentyYearLandPrice}, ` +
        `annualRent=${result.annualRent}, ` +
        `items=${result.baseResult.itemResults.length}\n`,
    );
    return 0;
  }

  if (file.calculationType === "capacity-increase") {
    const result = calculateChangePremiumWithCapacityIncrease({
      parcelBefore: file.input.parcelBefore,
      parcelAfter: file.input.parcelAfter,
      prices: file.input.prices,
      itemsBefore: file.input.itemsBefore,
      itemsAfter: file.input.itemsAfter,
    });
    const md = formatCapacityIncreaseResult(result);
    writeReport(md, args.outPath);
    process.stderr.write(
      `[demo] capacity-increase: mainIndustrialLandType=${file.input.mainIndustrialLandType}, ` +
        `base.premium=${result.base.premium}, ` +
        `capacityIncreasePremium=${result.capacityIncreasePremium}\n`,
    );
    return 0;
  }

  // Should be unreachable given validation, but guard for future ct values.
  process.stderr.write(`[demo] 错误：未知的 calculationType。\n`);
  return 2;
}

function runCsv(args: CliArgs): number {
  let raw: string;
  try {
    raw = readFileSync(args.inputPath, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    process.stderr.write(
      formatError(new DemoInputError(`无法读取示例文件 ${args.inputPath}: ${reason}`)) +
        "\n",
    );
    return 2;
  }

  const parsed = parseNewSupplyCsv(raw);
  if (parsed.errors.length > 0 || parsed.value === null) {
    process.stderr.write(formatTopLevelErrors(args.inputPath, parsed.errors) + "\n");
    return 2;
  }

  const { parcel, prices, items } = parsed.value.input;
  const result: CalculationResult = calculateNewSupplyLandPrice({
    parcel,
    prices,
    items,
  });
  const csv = formatItemResultsCsv(result);
  writeReport(csv, args.outPath);
  process.stderr.write(
    `[demo] csv-new-supply: totalLandPrice=${result.totalLandPrice}, ` +
      `items=${result.itemResults.length}, ` +
      `messages=${result.validationMessages.length}\n`,
  );
  return 0;
}

async function runXlsx(args: CliArgs): Promise<number> {
  let buffer: Buffer;
  try {
    buffer = readFileSync(args.inputPath);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    process.stderr.write(
      formatError(new DemoInputError(`无法读取示例文件 ${args.inputPath}: ${reason}`)) +
        "\n",
    );
    return 2;
  }

  const parsed = await parseNewSupplyXlsx(new Uint8Array(buffer));
  if (parsed.errors.length > 0 || parsed.value === null) {
    process.stderr.write(formatTopLevelErrors(args.inputPath, parsed.errors) + "\n");
    return 2;
  }

  const { parcel, prices, items } = parsed.value.input;
  const result: CalculationResult = calculateNewSupplyLandPrice({
    parcel,
    prices,
    items,
  });
  const xlsx = await formatItemResultsXlsx(result, prices);
  if (args.outPath) {
    writeFileSync(resolve(args.outPath), xlsx);
    process.stderr.write(`[demo] 报告已写入 ${resolve(args.outPath)}\n`);
  } else {
    process.stdout.write(xlsx);
  }
  process.stderr.write(
    `[demo] xlsx-new-supply: totalLandPrice=${result.totalLandPrice}, ` +
      `items=${result.itemResults.length}, ` +
      `messages=${result.validationMessages.length}\n`,
  );
  return 0;
}

function runBatch(
  args: CliArgs,
  batch: { items: { title?: string; file: { calculationType: string } & unknown }[] },
  itemResults: BatchItemResult[],
): number {
  const cases: BatchCaseOutput[] = batch.items.map((item, idx) => {
    const ir = itemResults[idx];
    if (!ir || !ir.value) {
      return {
        index: idx,
        title: item.title,
        calculationType: "unknown",
        result: null,
        validationMessages: ir?.errors ?? [
          {
            level: "error",
            field: `items[${idx}]`,
            message: "项目未通过校验。",
          },
        ],
      };
    }
    const file = ir.value;
    if (file.calculationType === "new-supply") {
      const { parcel, prices, items } = file.input;
      const result: CalculationResult = calculateNewSupplyLandPrice({
        parcel,
        prices,
        items,
      });
      return {
        index: idx,
        title: item.title,
        calculationType: "new-supply",
        result,
        validationMessages: result.validationMessages,
        newSupply: { parcel, prices },
      };
    }
    if (file.calculationType === "change-premium") {
      const result: ChangePremiumResult = calculateChangePremium(file.input);
      return {
        index: idx,
        title: item.title,
        calculationType: "change-premium",
        result,
        validationMessages: [
          ...result.beforeResult.validationMessages,
          ...result.afterResult.validationMessages,
        ],
        changePremium: {
          projectName: file.input.parcelBefore.projectName,
        },
      };
    }
    // Defensive: validateDemoFile should not produce anything else.
    return {
      index: idx,
      title: item.title,
      calculationType: "unknown",
      result: null,
      validationMessages: [
        {
          level: "error",
          field: `items[${idx}]`,
          message: `不支持的 calculationType：${(file as { calculationType: string }).calculationType}`,
        },
      ],
    };
  });

  const md = formatBatchResult(cases);
  writeReport(md, args.outPath);

  const valid = cases.filter(
    (c) => c.calculationType === "new-supply" || c.calculationType === "change-premium",
  ).length;
  const invalid = cases.length - valid;
  process.stderr.write(
    `[demo] batch: cases=${cases.length}, valid=${valid}, invalid=${invalid}\n`,
  );
  return 0;
}

function writeReport(md: string, outPath: string | undefined): void {
  if (outPath) {
    writeFileSync(resolve(outPath), md, "utf8");
    process.stderr.write(`[demo] 报告已写入 ${resolve(outPath)}\n`);
  } else {
    process.stdout.write(md);
    if (!md.endsWith("\n")) process.stdout.write("\n");
  }
}

function formatError(err: unknown): string {
  if (err instanceof DemoInputError) return `[demo] 错误：${err.message}`;
  if (err instanceof Error) return `[demo] 错误：${err.message}`;
  return `[demo] 错误：${String(err)}`;
}

function formatTopLevelErrors(
  source: string,
  errors: { field?: string; message: string }[],
): string {
  const head = `[demo] 错误：${source}: 共 ${errors.length} 处错误：`;
  const body = errors
    .map((e, i) => `  ${i + 1}. [${e.field ?? "<root>"}] ${e.message}`)
    .join("\n");
  return `${head}\n${body}`;
}

// Run when invoked directly (not when imported by tests).
const invokedDirectly =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  process.argv[1].endsWith("runner.ts");

if (invokedDirectly) {
  const argv = process.argv.slice(2);
  const ext = extname(argv[0] ?? "").toLowerCase();
  if (ext === ".xlsx") {
    runDemoAsync(argv)
      .then((code) => {
        if (typeof process !== "undefined") process.exit(code);
      })
      .catch((err: unknown) => {
        process.stderr.write(formatError(err) + "\n");
        if (typeof process !== "undefined") process.exit(2);
      });
  } else {
    const code = runDemo(argv);
    if (typeof process !== "undefined") {
      process.exit(code);
    }
  }
}