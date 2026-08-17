import { describe, expect, it } from "vitest";
import { openApiDocument } from "@/lib/api/openapi";

describe("LocalForge OpenAPI contract", () => {
  it("publishes only the approved processing operations", () => {
    expect(openApiDocument.openapi).toBe("3.1.0");
    expect(Object.keys(openApiDocument.paths)).toEqual([
      "/health",
      "/v1/pdfs/inspect",
      "/v1/pdfs/to-markdown",
      "/v1/images/optimize",
      "/v1/web-assets/favicon-bundle",
    ]);
    expect(openApiDocument["x-mcp"].tools).toEqual([
      "inspect_pdf",
      "extract_pdf_markdown",
      "optimize_image",
      "generate_web_asset_bundle",
    ]);
  });

  it("documents multipart uploads and binary outputs", () => {
    const imageOperation = openApiDocument.paths["/v1/images/optimize"].post;
    const faviconOperation =
      openApiDocument.paths["/v1/web-assets/favicon-bundle"].post;

    expect(imageOperation.requestBody.content).toHaveProperty(
      "multipart/form-data"
    );
    expect(imageOperation.responses["200"].content).toHaveProperty(
      "image/webp"
    );
    expect(faviconOperation.responses["200"].content).toHaveProperty(
      "application/zip"
    );
  });
});
