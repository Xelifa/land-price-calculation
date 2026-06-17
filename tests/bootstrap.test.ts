import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const entryPoint = readFileSync(
  resolve(here, "../src/index.ts"),
  "utf8",
);

describe("core entry point", () => {
  it("prints the required startup banner", () => {
    expect(entryPoint).toContain(
      "Shenzhen Land Price Calculation Tool core project started.",
    );
  });
});
