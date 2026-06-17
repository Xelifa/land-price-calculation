// Top-level App component for the v0.2 WebUI MVP.

import React, { useState } from "react";
import { ConfigProvider, Layout, Space, Typography, theme } from "antd";
import zhCN from "antd/locale/zh_CN";

import { FileUpload } from "./components/FileUpload.js";
import { ResultView } from "./components/ResultView.js";
import type { RunFileOutput } from "./adapters/runFile.js";

const { Header, Content, Footer } = Layout;
const { Title, Paragraph } = Typography;

interface State {
  readonly output: RunFileOutput | null;
  readonly fileName: string;
  readonly inlineMarkdown: string;
}

export function App(): JSX.Element {
  const [state, setState] = useState<State>({
    output: null,
    fileName: "",
    inlineMarkdown: "",
  });

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: { colorPrimary: "#1677ff" },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        <Header style={{ background: "#fff", paddingInline: 24 }}>
          <Title level={3} style={{ margin: 0 }}>
            深圳市地价测算可视化工具
          </Title>
          <Paragraph type="secondary" style={{ margin: 0, fontSize: 12 }}>
            v0.2 WebUI MVP · 文件驱动 · 核心引擎 v0.1
          </Paragraph>
        </Header>
        <Content style={{ padding: 24 }}>
          <Space direction="vertical" size={24} style={{ width: "100%" }}>
            <FileUpload
              onResult={async (out, fileName) => {
                const md = await renderInlineMarkdown(out);
                setState({ output: out, fileName, inlineMarkdown: md });
              }}
            />
            {state.output && (
              <ResultView
                result={state.output.result}
                sourceFileName={state.fileName}
                inlineMarkdown={state.inlineMarkdown}
              />
            )}
          </Space>
        </Content>
        <Footer style={{ textAlign: "center", fontSize: 12 }}>
          测算结果由核心引擎生成；本工具不抓取 / 不调用官方查询网站。
        </Footer>
      </Layout>
    </ConfigProvider>
  );
}

async function renderInlineMarkdown(out: RunFileOutput): Promise<string> {
  // Lazy-load the Markdown exporter so the initial bundle stays small.
  // The exporter is pure (no DOM) and safe to import here.
  const mod = await import("../export/markdown.js");
  const r = out.result;
  const exportable = mod as typeof import("../export/markdown.js");

  switch (r.calculationTypeRaw) {
    case "new-supply":
      if (r.itemResults && r.marketPrices) {
        return exportable.formatNewSupplyResult(
          {
            projectName: r.projectName ?? "—",
            parcelId: undefined,
            landArea: 0,
            supplyMethod: "招拍挂",
            calculationType: "新供应土地",
            calculationDate: r.calculationDate ?? "—",
            mainLandUse: "住宅",
            projectType: "普通项目",
            totalGfa: r.totalChargeableGfa ?? 0,
          } as never,
          r.marketPrices,
          {
            itemResults: r.itemResults as never,
            totalLandPrice: r.totalLandPrice ?? 0,
            totalChargeableGfa: r.totalChargeableGfa ?? 0,
            averageFloorLandPrice: r.averageFloorLandPrice ?? 0,
            validationMessages: [...r.validationMessages],
          },
        );
      }
      break;
    case "change-premium":
      if (r.beforeResult && r.afterResult) {
        return exportable.formatChangePremiumResult(
          {
            beforeResult: r.beforeResult,
            afterResult: r.afterResult,
            difference:
              r.afterResult.totalLandPrice - r.beforeResult.totalLandPrice,
            premium: r.premium ?? 0,
          },
          r.projectName,
        );
      }
      break;
    case "excess-gfa":
      if (r.beforeResult && r.afterResult) {
        return exportable.formatExcessGfaResult({
          base: {
            beforeResult: r.beforeResult,
            afterResult: r.afterResult,
            difference:
              r.afterResult.totalLandPrice - r.beforeResult.totalLandPrice,
            premium:
              (r.afterResult.totalLandPrice - r.beforeResult.totalLandPrice) *
              1.3,
          },
          excessGfaPremium: r.premium ?? 0,
          note: r.note,
        });
      }
      break;
    case "temporary-use":
    case "short-term-lease":
      if (r.itemResults) {
        return exportable.formatTemporaryUseResult(
          {
            baseResult: {
              itemResults: r.itemResults as never,
              totalLandPrice: r.totalLandPrice ?? 0,
              totalChargeableGfa: r.totalChargeableGfa ?? 0,
              averageFloorLandPrice: r.averageFloorLandPrice ?? 0,
              validationMessages: [...r.validationMessages],
            },
            totalFee: r.totalFee ?? 0,
            note: r.note,
          },
          r.projectName ?? "—",
          r.kindLabel ?? "临时用地使用费",
        );
      }
      break;
    case "lease-rent":
      if (r.itemResults) {
        return exportable.formatLeaseRentResult({
          baseResult: {
            itemResults: r.itemResults as never,
            totalLandPrice: r.totalLandPrice ?? 0,
            totalChargeableGfa: r.totalChargeableGfa ?? 0,
            averageFloorLandPrice: r.averageFloorLandPrice ?? 0,
            validationMessages: [...r.validationMessages],
          },
          twentyYearLandPrice: r.twentyYearLandPrice ?? 0,
          annualRent: r.annualRent ?? 0,
          note: r.note,
          validationMessages: [...r.validationMessages],
        });
      }
      break;
    case "capacity-increase":
      if (r.beforeResult && r.afterResult) {
        return exportable.formatCapacityIncreaseResult({
          base: {
            beforeResult: r.beforeResult,
            afterResult: r.afterResult,
            difference:
              r.afterResult.totalLandPrice - r.beforeResult.totalLandPrice,
            premium: r.premium ?? 0,
          },
          itemResults: [],
          capacityIncreasePremium: r.capacityIncreasePremium ?? 0,
        });
      }
      break;
    case "batch":
      return [
        "# 批量测算汇总",
        "",
        `> 项目：${r.projectName ?? "—"}`,
        "",
        "| 项目 | 值 |",
        "|---|---:|",
        `| 宗地地价合计 (元) | ${r.totalLandPrice ?? 0} |`,
        `| 应补缴地价合计 (元) | ${r.premium ?? 0} |`,
        `| 校验消息数量 | ${r.validationMessages.length} |`,
      ].join("\n");
    default:
      break;
  }
  return "# 地价测算结果\n\n（缺少数据）\n";
}
