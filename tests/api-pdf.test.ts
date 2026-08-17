// @vitest-environment node

import { describe, expect, it } from "vitest";
import {
  extractPdfMarkdown,
  inspectPdf,
  parsePdfPages,
} from "@/lib/api/pdf/service";
import type { ToolError } from "@/lib/api/shared/tool-error";
import { createTestPdf } from "./fixtures/create-test-pdf";

describe("PDF API service", () => {
  it("classifies a native-text PDF without OCR", async () => {
    const result = await inspectPdf(createTestPdf());

    expect(result.pageCount).toBe(1);
    expect(result.pdfType).toBe("TextBased");
    expect(result.pagesNeedingOcr).toEqual([]);
    expect(result.requiresOcr).toBe(false);
    expect(result.confidence).toBeGreaterThan(0);
  });

  it("extracts Markdown and layout metadata", async () => {
    const result = await extractPdfMarkdown(
      createTestPdf("API extraction works with enough native text for routing")
    );

    expect(result.status).not.toBe("ocr_required");
    expect(result.markdown).toContain("API extraction works");
    expect(result.pageCount).toBe(1);
    expect(result.layout.isComplex).toBe(false);
  });

  it("converts 1-based page selections to native 0-based indexes", () => {
    expect(parsePdfPages("1, 3, 5-7")).toEqual([0, 2, 4, 5, 6]);
  });

  it("rejects data without a PDF signature", async () => {
    await expect(
      inspectPdf(new TextEncoder().encode("not a pdf"))
    ).rejects.toMatchObject({
      code: "UNSUPPORTED_MEDIA_TYPE",
    } satisfies Partial<ToolError>);
  });
});
