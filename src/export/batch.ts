// Batch Markdown export.
//
// A batch run produces an array of `BatchCaseOutput`s — one per case,
// regardless of whether the case validated successfully. The Markdown
// report includes a summary table plus a per-case section (engine
// output when valid, validation messages when invalid).

import type { ChangePremiumResult } from "../types/change-premium.js";
import type { CalculationResult } from "../types/calculation-result.js";
import type { MarketPriceSet } from "../types/market-price.js";
import type { Parcel } from "../types/parcel.js";
import type { ValidationMessage } from "../types/validation.js";

import {
  formatChangePremiumResult,
  formatNewSupplyResult,
} from "./markdown.js";

export interface BatchCaseOutput {
  readonly index: number;
  readonly title: string | undefined;
  readonly calculationType: "new-supply" | "change-premium" | "unknown";
  readonly result: CalculationResult | ChangePremiumResult | null;
  readonly validationMessages: ValidationMessage[];
  /** Provided when calculationType === "new-supply" so we can render the full report. */
  readonly newSupply?: { parcel: Parcel; prices: MarketPriceSet };
  /** Provided when calculationType === "change-premium". */
  readonly changePremium?: { projectName: string };
}

export function formatBatchResult(cases: BatchCaseOutput[]): string {
  const lines: string[] = [
    "# 批量地价测算报告",
    "",
    `> 共 ${cases.length} 个案例　·　时点：${new Date().toISOString().slice(0, 10)}`,
    "",
    formatBatchSummary(cases),
    "",
  ];

  cases.forEach((c, idx) => {
    lines.push("", formatBatchCase(c, idx), "");
  });

  return lines.join("\n");
}

export function formatBatchSummary(cases: BatchCaseOutput[]): string {
  const lines: string[] = ["## 批量测算汇总", "", "| 序号 | 标题 | 类型 | 宗地地价 (元) | 应补缴地价 (元) | 校验消息数 | 状态 |", "|---:|---|---|---:|---:|---:|---|"];
  let totalLandPrice = 0;
  let totalPremium = 0;
  for (const c of cases) {
    let landPrice = 0;
    let premium = 0;
    let calcType = "unknown";
    if (c.calculationType === "new-supply" && c.result) {
      landPrice = (c.result as CalculationResult).totalLandPrice;
      calcType = "新供应土地";
    } else if (c.calculationType === "change-premium" && c.result) {
      const cp = c.result as ChangePremiumResult;
      landPrice = cp.afterResult.totalLandPrice;
      premium = cp.premium;
      calcType = "变更补缴";
    } else {
      calcType = "校验失败";
    }
    totalLandPrice += landPrice;
    totalPremium += premium;
    const status = c.calculationType === "unknown" ? "❌ 失败" : "✅ 通过";
    const title = c.title ?? `case-${c.index + 1}`;
    lines.push(
      `| ${c.index + 1} | ${title} | ${calcType} | ${formatNumber(landPrice)} | ${formatNumber(premium)} | ${c.validationMessages.length} | ${status} |`,
    );
  }
  lines.push("", `> 累计宗地地价：**${formatNumber(totalLandPrice)} 元**　·　累计应补缴地价：**${formatNumber(totalPremium)} 元**`);
  return lines.join("\n");
}

export function formatBatchCase(c: BatchCaseOutput, idx: number): string {
  const heading = `## 案例 ${idx + 1}：${c.title ?? `case-${idx + 1}`}`;
  const lines: string[] = [heading, ""];

  if (c.calculationType === "new-supply" && c.result && c.newSupply) {
    const { parcel, prices } = c.newSupply;
    const result = c.result as CalculationResult;
    lines.push(`**类型**：新供应土地　·　**项目**：${parcel.projectName}`);
    lines.push("");
    lines.push(formatNewSupplyResult(parcel, prices, result));
    return lines.join("\n");
  }
  if (c.calculationType === "change-premium" && c.result && c.changePremium) {
    const result = c.result as ChangePremiumResult;
    lines.push(`**类型**：变更补缴　·　**项目**：${c.changePremium.projectName}`);
    lines.push("");
    lines.push(formatChangePremiumResult(result, c.changePremium.projectName));
    return lines.join("\n");
  }

  // Validation-failed case.
  lines.push(`**类型**：校验失败`, "");
  lines.push("**校验消息**：", "");
  if (c.validationMessages.length === 0) {
    lines.push("（无消息）");
  } else {
    lines.push("| 字段 | 消息 | 建议 |", "|---|---|---|");
    for (const m of c.validationMessages) {
      lines.push(
        `| ${m.field ?? "<root>"} | ${m.message} | ${m.suggestion ?? "—"} |`,
      );
    }
  }
  return lines.join("\n");
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const rounded = Math.round(n * 1_000_000) / 1_000_000;
  return String(rounded);
}