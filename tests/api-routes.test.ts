// @vitest-environment node

import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { POST as optimizeImageRoute } from "@/app/v1/images/optimize/route";
import { POST as inspectPdfRoute } from "@/app/v1/pdfs/inspect/route";
import { POST as extractPdfRoute } from "@/app/v1/pdfs/to-markdown/route";
import { POST as faviconBundleRoute } from "@/app/v1/web-assets/favicon-bundle/route";
import { createTestPdf } from "./fixtures/create-test-pdf";

const REQUEST_ID_PATTERN = /^req_/;

const createMultipartRequest = (
  url: string,
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
  fields: Record<string, string> = {}
): Request => {
  const boundary = "localforge-test-boundary";
  const chunks = [
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mimeType}\r\n\r\n`
    ),
    Buffer.from(bytes),
    Buffer.from("\r\n"),
  ];
  for (const [key, value] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`
      )
    );
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`));
  const body = Buffer.concat(chunks);
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
    body: Uint8Array.from(body).buffer,
  });
};

describe("LocalForge REST routes", () => {
  it("returns an inspection envelope and request ID", async () => {
    const request = createMultipartRequest(
      "https://localforge.app/v1/pdfs/inspect",
      createTestPdf(),
      "test.pdf",
      "application/pdf"
    );
    const response = await inspectPdfRoute(request);
    const body = await response.json();

    expect(response.status, JSON.stringify(body)).toBe(200);
    expect(response.headers.get("x-request-id")).toMatch(REQUEST_ID_PATTERN);
    expect(body.data).toMatchObject({
      pdfType: "TextBased",
      pageCount: 1,
      requiresOcr: false,
    });
    expect(body.meta.requestId).toBe(response.headers.get("x-request-id"));
  });

  it("returns PDF Markdown with extraction status", async () => {
    const response = await extractPdfRoute(
      createMultipartRequest(
        "https://localforge.app/v1/pdfs/to-markdown",
        createTestPdf("Markdown route output"),
        "test.pdf",
        "application/pdf",
        { pages: "1" }
      )
    );
    const body = await response.json();

    expect(response.status, JSON.stringify(body)).toBe(200);
    expect(body.data.markdown).toContain("Markdown route output");
    expect(["complete", "partial"]).toContain(body.data.status);
  });

  it("returns optimized image bytes and metadata headers", async () => {
    const source = await sharp({
      create: {
        width: 32,
        height: 16,
        channels: 3,
        background: "#2288cc",
      },
    })
      .png()
      .toBuffer();
    const response = await optimizeImageRoute(
      createMultipartRequest(
        "https://localforge.app/v1/images/optimize",
        new Uint8Array(source),
        "source.png",
        "image/png",
        { format: "webp", width: "16" }
      )
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("x-image-width")).toBe("16");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });

  it("returns a complete favicon ZIP", async () => {
    const source = await sharp({
      create: {
        width: 64,
        height: 64,
        channels: 4,
        background: "#e64637",
      },
    })
      .png()
      .toBuffer();
    const response = await faviconBundleRoute(
      createMultipartRequest(
        "https://localforge.app/v1/web-assets/favicon-bundle",
        new Uint8Array(source),
        "logo.png",
        "image/png",
        { name: "LocalForge", shortName: "Forge" }
      )
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    expect(response.headers.get("x-bundle-file-count")).toBe("8");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });

  it("returns RFC 9457-style validation errors", async () => {
    const source = await sharp({
      create: {
        width: 8,
        height: 8,
        channels: 3,
        background: "#ff0000",
      },
    })
      .png()
      .toBuffer();
    const request = createMultipartRequest(
      "https://localforge.app/v1/images/optimize",
      new Uint8Array(source),
      "source.png",
      "image/png",
      { width: "0" }
    );
    const response = await optimizeImageRoute(request);
    const body = await response.json();

    expect(response.status, JSON.stringify(body)).toBe(422);
    expect(response.headers.get("content-type")).toContain(
      "application/problem+json"
    );
    expect(body).toMatchObject({
      title: "Validation Error",
      status: 422,
      instance: "/v1/images/optimize",
    });
  });

  it("rejects non-multipart requests", async () => {
    const response = await inspectPdfRoute(
      new Request("https://localforge.app/v1/pdfs/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
    );

    expect(response.status).toBe(415);
  });
});
