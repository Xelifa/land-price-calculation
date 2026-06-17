// Top-level App component for the WebUI MVP.
//
// Two navigation entries (file upload + manual entry), each with its
// own state. Manual entry reuses the existing `ResultView` for the
// result display.

import React, { useState } from "react";
import {
  ConfigProvider,
  Layout,
  Menu,
  Space,
  Typography,
  theme,
} from "antd";
import zhCN from "antd/locale/zh_CN";
import type { MenuProps } from "antd";

import { FileUpload } from "./components/FileUpload.js";
import { ManualEntryPage } from "./components/ManualEntryPage.js";
import { ResultView } from "./components/ResultView.js";
import { buildInlineMarkdown } from "./adapters/buildInlineMarkdown.js";
import type { RunFileOutput } from "./adapters/runFile.js";

const { Header, Content, Footer } = Layout;
const { Title, Paragraph } = Typography;

type PageKey = "file" | "manual";

interface FileState {
  readonly output: RunFileOutput | null;
  readonly fileName: string;
  readonly inlineMarkdown: string;
}

export function App(): JSX.Element {
  const [page, setPage] = useState<PageKey>("file");
  const [fileState, setFileState] = useState<FileState>({
    output: null,
    fileName: "",
    inlineMarkdown: "",
  });

  const items: MenuProps["items"] = [
    { key: "file", label: "文件测算" },
    { key: "manual", label: "手动测算" },
  ];

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: { colorPrimary: "#1677ff" },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        <Header
          style={{
            background: "#fff",
            paddingInline: 24,
            display: "flex",
            alignItems: "center",
          }}
        >
          <div style={{ flex: 1 }}>
            <Title level={3} style={{ margin: 0 }}>
              深圳市地价测算可视化工具
            </Title>
            <Paragraph type="secondary" style={{ margin: 0, fontSize: 12 }}>
              WebUI MVP · 文件驱动 + 手动测算 · 核心引擎 v0.1
            </Paragraph>
          </div>
          <Menu
            mode="horizontal"
            selectedKeys={[page]}
            onClick={(e) => setPage(e.key as PageKey)}
            items={items}
          />
        </Header>
        <Content style={{ padding: 24 }}>
          <Space direction="vertical" size={24} style={{ width: "100%" }}>
            {page === "file" && (
              <>
                <FileUpload
                  onResult={async (out, fileName) => {
                    const md = buildInlineMarkdown(out);
                    setFileState({ output: out, fileName, inlineMarkdown: md });
                  }}
                />
                {fileState.output && (
                  <ResultView
                    result={fileState.output.result}
                    sourceFileName={fileState.fileName}
                    inlineMarkdown={fileState.inlineMarkdown}
                  />
                )}
              </>
            )}
            {page === "manual" && <ManualEntryPage onResult={undefined} />}
          </Space>
        </Content>
        <Footer style={{ textAlign: "center", fontSize: 12 }}>
          测算结果由核心引擎生成；本工具不抓取 / 不调用官方查询网站。
        </Footer>
      </Layout>
    </ConfigProvider>
  );
}
