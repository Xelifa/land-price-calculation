// Node-only file loader for demo JSON inputs.
//
// Kept in a separate file from `./input.ts` so browser bundles
// (Vite) don't drag in `node:fs`. Node consumers (CLI runner, vitest)
// import `loadDemoFile` from here; browser consumers use
// `parseDemoJson` from `./input.ts` directly.

import { readFileSync } from "node:fs";

import { DemoInputError, parseDemoJson, type DemoFile } from "./input.js";

export function loadDemoFile(path: string): DemoFile {
  let raw: string;
  try {
    raw = readFileSync(path, "utf8");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new DemoInputError(`无法读取示例文件 ${path}: ${reason}`);
  }
  return parseDemoJson(raw, path);
}
