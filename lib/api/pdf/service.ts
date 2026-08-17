import {
  classifyPdfAsync,
  extractPagesMarkdownAsync,
  type PdfType,
} from "@firecrawl/pdf-inspector";
import { parsePageSelection } from "@/lib/pdf-to-markdown";
import { ToolError } from "../shared/tool-error";

export const MAX_PDF_BYTES = 25 * 1024 * 1024;
export const MAX_PDF_PAGES_PER_REQUEST = 500;

export const PDF_EXTENSIONS = [".pdf"];
export const PDF_MIME_TYPES = ["application/pdf"];

const ENCRYPTED_PDF_ERROR_PATTERN = /password|encrypted/i;
const ENCODING_ISSUE_PATTERN = /encoding|garbled|gid/i;

export interface PdfInspection {
  confidence: number;
  pageCount: number;
  pagesNeedingOcr: number[];
  pdfType: PdfType;
  processingTimeMs: number;
  requiresOcr: boolean;
}

export interface PdfMarkdownExtraction {
  confidence: number;
  hasEncodingIssues: boolean;
  layout: {
    isComplex: boolean;
    pagesWithColumns: number[];
    pagesWithTables: number[];
  };
  markdown: string;
  ocrReasonsByPage: Array<{ page: number; reasons: string[] }>;
  pageCount: number;
  pagesNeedingOcr: number[];
  pdfType: PdfType;
  processingTimeMs: number;
  status: "complete" | "partial" | "ocr_required";
  title?: string;
}

const assertPdfBytes = (bytes: Uint8Array): void => {
  if (bytes.byteLength === 0) {
    throw new ToolError("INVALID_INPUT", "The PDF is empty.");
  }

  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new ToolError("FILE_TOO_LARGE", "The PDF must be 25 MB or smaller.");
  }

  const signature = new TextDecoder("ascii").decode(bytes.subarray(0, 5));
  if (signature !== "%PDF-") {
    throw new ToolError(
      "UNSUPPORTED_MEDIA_TYPE",
      "The uploaded file does not have a valid PDF signature."
    );
  }
};

const toPdfBuffer = (bytes: Uint8Array): Buffer =>
  Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);

const normalizePdfError = (error: unknown): ToolError => {
  const message = error instanceof Error ? error.message : String(error);
  if (ENCRYPTED_PDF_ERROR_PATTERN.test(message)) {
    return new ToolError(
      "INVALID_INPUT",
      "Encrypted PDFs are not supported by this endpoint.",
      { cause: error }
    );
  }

  return new ToolError(
    "PROCESSING_FAILED",
    "The PDF could not be inspected. It may be malformed or unsupported.",
    { cause: error }
  );
};

export const parsePdfPages = (value?: string): number[] | undefined => {
  if (!value) {
    return;
  }

  const selection = parsePageSelection(value);
  if (selection.error) {
    throw new ToolError("INVALID_INPUT", selection.error);
  }

  if (!selection.pages?.length) {
    return;
  }

  if (selection.pages.length > MAX_PDF_PAGES_PER_REQUEST) {
    throw new ToolError(
      "INVALID_INPUT",
      `Select ${MAX_PDF_PAGES_PER_REQUEST} pages or fewer per request.`
    );
  }

  return selection.pages.map((page) => page - 1);
};

export const inspectPdf = async (bytes: Uint8Array): Promise<PdfInspection> => {
  assertPdfBytes(bytes);
  const startedAt = performance.now();

  try {
    const result = await classifyPdfAsync(toPdfBuffer(bytes));
    const pagesNeedingOcr = result.pagesNeedingOcr.map((page) => page + 1);

    return {
      pdfType: result.pdfType,
      pageCount: result.pageCount,
      pagesNeedingOcr,
      requiresOcr: pagesNeedingOcr.length > 0,
      confidence: result.confidence,
      processingTimeMs: Math.round((performance.now() - startedAt) * 100) / 100,
    };
  } catch (error) {
    throw normalizePdfError(error);
  }
};

export const extractPdfMarkdown = async (
  bytes: Uint8Array,
  options: { pages?: number[] } = {}
): Promise<PdfMarkdownExtraction> => {
  assertPdfBytes(bytes);
  const startedAt = performance.now();

  try {
    const buffer = toPdfBuffer(bytes);
    const [classification, extraction] = await Promise.all([
      classifyPdfAsync(buffer),
      extractPagesMarkdownAsync(buffer, options.pages),
    ]);
    const markdown = extraction.pages
      .map((page) => page.markdown.trim())
      .filter(Boolean)
      .join("\n\n");
    const hasOcrPages = extraction.pagesNeedingOcr.length > 0;
    let status: PdfMarkdownExtraction["status"] = "ocr_required";
    if (markdown) {
      status = hasOcrPages ? "partial" : "complete";
    }

    return {
      status,
      markdown,
      pdfType: classification.pdfType,
      pageCount: classification.pageCount,
      pagesNeedingOcr: extraction.pagesNeedingOcr,
      ocrReasonsByPage: extraction.ocrReasonsByPage,
      confidence: classification.confidence,
      processingTimeMs: Math.round((performance.now() - startedAt) * 100) / 100,
      hasEncodingIssues: extraction.ocrReasonsByPage.some(({ reasons }) =>
        reasons.some((reason) => ENCODING_ISSUE_PATTERN.test(reason))
      ),
      layout: {
        isComplex: extraction.isComplex,
        pagesWithColumns: extraction.pagesWithColumns,
        pagesWithTables: extraction.pagesWithTables,
      },
    };
  } catch (error) {
    throw normalizePdfError(error);
  }
};
