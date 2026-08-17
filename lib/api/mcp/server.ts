import { createHash } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  type ImageOptimizationOptions,
  imageOptimizationOptionsSchema,
} from "../images/schema";
import { MAX_IMAGE_BYTES, optimizeImage } from "../images/service";
import {
  extractPdfMarkdown,
  inspectPdf,
  MAX_PDF_BYTES,
  parsePdfPages,
} from "../pdf/service";
import { decodeBase64File } from "../shared/files";
import { ToolError } from "../shared/tool-error";
import { faviconBundleOptionsSchema } from "../web-assets/schema";
import { generateFaviconBundle } from "../web-assets/service";

const MAX_PDF_BASE64_CHARACTERS = Math.ceil((MAX_PDF_BYTES * 4) / 3) + 4;
const MAX_IMAGE_BASE64_CHARACTERS = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4;
const HEX_COLOR_PATTERN = /^#[\da-fA-F]{6}$/;
const HEX_COLOR_WITH_ALPHA_PATTERN = /^#[\da-fA-F]{6}(?:[\da-fA-F]{2})?$/;

const TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const pdfBase64Schema = z
  .string()
  .min(1)
  .max(MAX_PDF_BASE64_CHARACTERS)
  .describe("Base64-encoded PDF bytes. Do not include a data URL prefix.");

const imageBase64Schema = z
  .string()
  .min(1)
  .max(MAX_IMAGE_BASE64_CHARACTERS)
  .describe("Base64-encoded image bytes. Do not include a data URL prefix.");

const artifactUri = (kind: string, bytes: Uint8Array): string => {
  const digest = createHash("sha256").update(bytes).digest("hex").slice(0, 20);
  return `urn:localforge:${kind}:${digest}`;
};

const toBase64 = (bytes: Uint8Array): string =>
  Buffer.from(bytes).toString("base64");

const toolFailure = (error: unknown) => {
  const message =
    error instanceof ToolError
      ? error.message
      : "The LocalForge tool could not complete the request.";

  if (!(error instanceof ToolError)) {
    process.stderr.write(
      `${JSON.stringify({
        level: "error",
        message: "Unhandled LocalForge MCP tool error",
        error: error instanceof Error ? error.message : String(error),
      })}\n`
    );
  }

  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
};

const parseImageOptions = (input: {
  background?: string;
  fit?: ImageOptimizationOptions["fit"];
  format?: ImageOptimizationOptions["format"];
  height?: number;
  quality?: number;
  width?: number;
  withoutEnlargement?: boolean;
}): ImageOptimizationOptions => imageOptimizationOptionsSchema.parse(input);

export const createLocalForgeMcpServer = (): McpServer => {
  const server = new McpServer({
    name: "localforge",
    version: "1.0.0",
  });

  server.registerTool(
    "inspect_pdf",
    {
      title: "Inspect PDF",
      description:
        "Classify a PDF and report its page count, confidence, and 1-based pages that require OCR. This tool does not run OCR.",
      inputSchema: {
        dataBase64: pdfBase64Schema,
      },
      annotations: TOOL_ANNOTATIONS,
    },
    async ({ dataBase64 }) => {
      try {
        const bytes = decodeBase64File(dataBase64, MAX_PDF_BYTES);
        const inspection = await inspectPdf(bytes);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(inspection, null, 2),
            },
          ],
          structuredContent: { ...inspection },
        };
      } catch (error) {
        return toolFailure(error);
      }
    }
  );

  server.registerTool(
    "extract_pdf_markdown",
    {
      title: "Extract PDF Markdown",
      description:
        "Extract structured Markdown from native-text PDF pages and report pages requiring downstream OCR.",
      inputSchema: {
        dataBase64: pdfBase64Schema,
        pages: z
          .string()
          .trim()
          .max(2000)
          .optional()
          .describe("Optional 1-based page selection such as '1,3,5-8'."),
      },
      annotations: TOOL_ANNOTATIONS,
    },
    async ({ dataBase64, pages }) => {
      try {
        const bytes = decodeBase64File(dataBase64, MAX_PDF_BYTES);
        const result = await extractPdfMarkdown(bytes, {
          pages: parsePdfPages(pages),
        });
        const summary = {
          status: result.status,
          pdfType: result.pdfType,
          pageCount: result.pageCount,
          pagesNeedingOcr: result.pagesNeedingOcr,
          processingTimeMs: result.processingTimeMs,
          layout: result.layout,
        };

        return {
          content: [
            { type: "text", text: JSON.stringify(summary, null, 2) },
            {
              type: "resource",
              resource: {
                uri: artifactUri(
                  "pdf-markdown",
                  new TextEncoder().encode(result.markdown)
                ),
                mimeType: "text/markdown",
                text: result.markdown,
              },
            },
          ],
          structuredContent: {
            ...summary,
            markdown: result.markdown,
          },
        };
      } catch (error) {
        return toolFailure(error);
      }
    }
  );

  server.registerTool(
    "optimize_image",
    {
      title: "Optimize Image",
      description:
        "Resize, auto-orient, strip metadata, and encode an image as AVIF, JPEG, PNG, or WebP.",
      inputSchema: {
        dataBase64: imageBase64Schema,
        filename: z.string().trim().min(1).max(255).default("image"),
        format: z.enum(["avif", "jpeg", "png", "webp"]).default("webp"),
        width: z.number().int().min(1).max(8192).optional(),
        height: z.number().int().min(1).max(8192).optional(),
        fit: z
          .enum(["contain", "cover", "fill", "inside", "outside"])
          .default("inside"),
        quality: z.number().int().min(1).max(100).default(82),
        withoutEnlargement: z.boolean().default(true),
        background: z.string().regex(HEX_COLOR_WITH_ALPHA_PATTERN).optional(),
      },
      annotations: TOOL_ANNOTATIONS,
    },
    async ({ dataBase64, filename, ...optionInput }) => {
      try {
        const bytes = decodeBase64File(dataBase64, MAX_IMAGE_BYTES);
        const result = await optimizeImage(
          bytes,
          filename,
          parseImageOptions(optionInput)
        );
        const metadata = {
          filename: result.filename,
          mimeType: result.mimeType,
          width: result.width,
          height: result.height,
          originalBytes: result.originalBytes,
          outputBytes: result.outputBytes,
          savingsPercent: result.savingsPercent,
        };

        return {
          content: [
            { type: "text", text: JSON.stringify(metadata, null, 2) },
            {
              type: "image",
              data: toBase64(result.bytes),
              mimeType: result.mimeType,
            },
          ],
          structuredContent: metadata,
        };
      } catch (error) {
        return toolFailure(error);
      }
    }
  );

  server.registerTool(
    "generate_web_asset_bundle",
    {
      title: "Generate Web Asset Bundle",
      description:
        "Generate a ZIP with favicon.ico, browser PNGs, Apple and Android icons, a web manifest, and HTML link tags.",
      inputSchema: {
        dataBase64: imageBase64Schema,
        name: z.string().trim().min(1).max(80).default("App"),
        shortName: z.string().trim().min(1).max(32).default("App"),
        themeColor: z.string().regex(HEX_COLOR_PATTERN).default("#ffffff"),
        backgroundColor: z.string().regex(HEX_COLOR_PATTERN).default("#ffffff"),
      },
      annotations: TOOL_ANNOTATIONS,
    },
    async ({ dataBase64, ...optionInput }) => {
      try {
        const bytes = decodeBase64File(dataBase64, MAX_IMAGE_BYTES);
        const options = faviconBundleOptionsSchema.parse(optionInput);
        const bundle = await generateFaviconBundle(bytes, options);
        const metadata = {
          filename: bundle.filename,
          mimeType: bundle.mimeType,
          outputBytes: bundle.bytes.byteLength,
          files: bundle.files,
        };

        return {
          content: [
            { type: "text", text: JSON.stringify(metadata, null, 2) },
            {
              type: "resource",
              resource: {
                uri: artifactUri("favicon-bundle", bundle.bytes),
                mimeType: bundle.mimeType,
                blob: toBase64(bundle.bytes),
              },
            },
          ],
          structuredContent: metadata,
        };
      } catch (error) {
        return toolFailure(error);
      }
    }
  );

  return server;
};
