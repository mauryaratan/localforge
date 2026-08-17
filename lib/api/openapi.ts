const problemSchema = {
  type: "object",
  required: ["type", "title", "status", "detail", "instance", "requestId"],
  properties: {
    type: { type: "string", format: "uri" },
    title: { type: "string" },
    status: { type: "integer", minimum: 400, maximum: 599 },
    detail: { type: "string" },
    instance: { type: "string" },
    requestId: { type: "string" },
  },
} as const;

const requestIdHeader = {
  description: "Request correlation identifier.",
  schema: { type: "string" },
} as const;

const problemResponse = (description: string) => ({
  description,
  headers: { "X-Request-Id": requestIdHeader },
  content: {
    "application/problem+json": {
      schema: { $ref: "#/components/schemas/Problem" },
    },
  },
});

const pdfUploadSchema = {
  type: "object",
  required: ["file"],
  properties: {
    file: {
      type: "string",
      format: "binary",
      description: "PDF file, up to 25 MB.",
    },
  },
} as const;

const imageUploadProperties = {
  file: {
    type: "string",
    format: "binary",
    description: "Source image, up to 20 MB and 40 megapixels.",
  },
} as const;

export const openApiDocument = {
  openapi: "3.1.0",
  jsonSchemaDialect: "https://json-schema.org/draft/2020-12/schema",
  info: {
    title: "LocalForge API",
    version: "1.0.0",
    description:
      "Stateless document and web-asset processing for applications and AI agents. Uploaded files are processed in memory and are not retained.",
    license: {
      name: "MIT",
      identifier: "MIT",
    },
  },
  security: [],
  servers: [{ url: "/", description: "Current LocalForge deployment" }],
  tags: [
    { name: "PDFs", description: "PDF inspection and Markdown extraction." },
    { name: "Images", description: "Image optimization and conversion." },
    {
      name: "Web Assets",
      description: "Ready-to-use web asset package generation.",
    },
    { name: "Operations", description: "Service health and discovery." },
  ],
  "x-service-info": {
    categories: ["developer-tools", "documents", "images"],
    docs: {
      homepage: "https://localforge.app",
      apiReference: "/openapi.json",
    },
  },
  "x-mcp": {
    endpoint: "/mcp",
    transport: "streamable-http",
    tools: [
      "inspect_pdf",
      "extract_pdf_markdown",
      "optimize_image",
      "generate_web_asset_bundle",
    ],
  },
  paths: {
    "/health": {
      get: {
        operationId: "getHealth",
        summary: "Check service health",
        tags: ["Operations"],
        responses: {
          "200": {
            description: "Service is ready.",
            headers: { "X-Request-Id": requestIdHeader },
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
              },
            },
          },
        },
      },
    },
    "/v1/pdfs/inspect": {
      post: {
        operationId: "inspectPdf",
        summary: "Inspect a PDF and identify pages requiring OCR",
        description:
          "Classifies a PDF as text-based, scanned, image-based, or mixed without running OCR.",
        tags: ["PDFs"],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": { schema: pdfUploadSchema },
          },
        },
        responses: {
          "200": {
            description: "PDF inspection result.",
            headers: { "X-Request-Id": requestIdHeader },
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PdfInspectionResponse" },
              },
            },
          },
          "400": problemResponse("Malformed request."),
          "413": problemResponse("PDF exceeds 25 MB."),
          "415": problemResponse("Unsupported file type."),
          "422": problemResponse("PDF could not be processed."),
          "500": problemResponse("Unexpected service failure."),
        },
      },
    },
    "/v1/pdfs/to-markdown": {
      post: {
        operationId: "extractPdfMarkdown",
        summary: "Extract structured Markdown from a PDF",
        description:
          "Extracts native text, headings, lists, links, tables, and layout metadata. Scanned pages are reported for downstream OCR.",
        tags: ["PDFs"],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                ...pdfUploadSchema,
                properties: {
                  ...pdfUploadSchema.properties,
                  pages: {
                    type: "string",
                    description:
                      "Optional 1-based pages and ranges, for example '1,3,5-8'. Maximum 500 selected pages.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "Markdown extraction result. Status may be partial or ocr_required.",
            headers: { "X-Request-Id": requestIdHeader },
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/PdfMarkdownResponse",
                },
              },
            },
          },
          "400": problemResponse("Malformed request."),
          "413": problemResponse("PDF exceeds 25 MB."),
          "415": problemResponse("Unsupported file type."),
          "422": problemResponse(
            "PDF or page selection could not be processed."
          ),
          "500": problemResponse("Unexpected service failure."),
        },
      },
    },
    "/v1/images/optimize": {
      post: {
        operationId: "optimizeImage",
        summary: "Resize, optimize, and convert an image",
        tags: ["Images"],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: {
                  ...imageUploadProperties,
                  format: {
                    type: "string",
                    enum: ["avif", "jpeg", "png", "webp"],
                    default: "webp",
                  },
                  width: { type: "integer", minimum: 1, maximum: 8192 },
                  height: { type: "integer", minimum: 1, maximum: 8192 },
                  fit: {
                    type: "string",
                    enum: ["contain", "cover", "fill", "inside", "outside"],
                    default: "inside",
                  },
                  quality: {
                    type: "integer",
                    minimum: 1,
                    maximum: 100,
                    default: 82,
                  },
                  withoutEnlargement: { type: "boolean", default: true },
                  background: {
                    type: "string",
                    pattern: "^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Optimized image bytes.",
            headers: {
              "X-Request-Id": requestIdHeader,
              "X-Image-Width": { schema: { type: "integer" } },
              "X-Image-Height": { schema: { type: "integer" } },
              "X-Image-Original-Bytes": { schema: { type: "integer" } },
              "X-Image-Output-Bytes": { schema: { type: "integer" } },
              "X-Image-Savings-Percent": { schema: { type: "number" } },
            },
            content: {
              "image/avif": { schema: { type: "string", format: "binary" } },
              "image/jpeg": { schema: { type: "string", format: "binary" } },
              "image/png": { schema: { type: "string", format: "binary" } },
              "image/webp": { schema: { type: "string", format: "binary" } },
            },
          },
          "400": problemResponse("Malformed request."),
          "413": problemResponse("Image exceeds 20 MB."),
          "415": problemResponse("Unsupported image type."),
          "422": problemResponse("Image options or source data are invalid."),
          "500": problemResponse("Unexpected service failure."),
        },
      },
    },
    "/v1/web-assets/favicon-bundle": {
      post: {
        operationId: "generateFaviconBundle",
        summary: "Generate a complete favicon and PWA icon bundle",
        description:
          "Returns a ZIP containing favicon.ico, PNG icons, Apple and Android icons, a web manifest, and HTML link tags.",
        tags: ["Web Assets"],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["file"],
                properties: {
                  ...imageUploadProperties,
                  name: { type: "string", minLength: 1, maxLength: 80 },
                  shortName: { type: "string", minLength: 1, maxLength: 32 },
                  themeColor: {
                    type: "string",
                    pattern: "^#[0-9a-fA-F]{6}$",
                    default: "#ffffff",
                  },
                  backgroundColor: {
                    type: "string",
                    pattern: "^#[0-9a-fA-F]{6}$",
                    default: "#ffffff",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "ZIP archive containing the generated assets.",
            headers: {
              "X-Request-Id": requestIdHeader,
              "X-Bundle-File-Count": { schema: { type: "integer" } },
            },
            content: {
              "application/zip": {
                schema: { type: "string", format: "binary" },
              },
            },
          },
          "400": problemResponse("Malformed request."),
          "413": problemResponse("Source image exceeds 20 MB."),
          "415": problemResponse("Unsupported image type."),
          "422": problemResponse("Image or bundle options are invalid."),
          "500": problemResponse("Unexpected service failure."),
        },
      },
    },
  },
  components: {
    schemas: {
      Problem: problemSchema,
      HealthResponse: {
        type: "object",
        required: ["status", "service", "version", "capabilities"],
        properties: {
          status: { type: "string", const: "ok" },
          service: { type: "string", const: "localforge-api" },
          version: { type: "string" },
          capabilities: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
      PdfInspection: {
        type: "object",
        required: [
          "pdfType",
          "pageCount",
          "pagesNeedingOcr",
          "requiresOcr",
          "confidence",
          "processingTimeMs",
        ],
        properties: {
          pdfType: {
            type: "string",
            enum: ["TextBased", "Scanned", "ImageBased", "Mixed"],
          },
          pageCount: { type: "integer", minimum: 1 },
          pagesNeedingOcr: {
            type: "array",
            items: { type: "integer", minimum: 1 },
          },
          requiresOcr: { type: "boolean" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
          processingTimeMs: { type: "number", minimum: 0 },
        },
      },
      PdfInspectionResponse: {
        type: "object",
        required: ["data", "meta"],
        properties: {
          data: { $ref: "#/components/schemas/PdfInspection" },
          meta: { $ref: "#/components/schemas/ResponseMeta" },
        },
      },
      PdfMarkdownResponse: {
        type: "object",
        required: ["data", "meta"],
        properties: {
          data: {
            type: "object",
            required: [
              "status",
              "markdown",
              "pdfType",
              "pageCount",
              "pagesNeedingOcr",
              "ocrReasonsByPage",
              "confidence",
              "processingTimeMs",
              "hasEncodingIssues",
              "layout",
            ],
            properties: {
              status: {
                type: "string",
                enum: ["complete", "partial", "ocr_required"],
              },
              markdown: { type: "string" },
              pdfType: {
                type: "string",
                enum: ["TextBased", "Scanned", "ImageBased", "Mixed"],
              },
              pageCount: { type: "integer", minimum: 1 },
              pagesNeedingOcr: {
                type: "array",
                items: { type: "integer", minimum: 1 },
              },
              ocrReasonsByPage: {
                type: "array",
                items: {
                  type: "object",
                  required: ["page", "reasons"],
                  properties: {
                    page: { type: "integer", minimum: 1 },
                    reasons: { type: "array", items: { type: "string" } },
                  },
                },
              },
              confidence: { type: "number", minimum: 0, maximum: 1 },
              processingTimeMs: { type: "number", minimum: 0 },
              hasEncodingIssues: { type: "boolean" },
              title: { type: "string" },
              layout: {
                type: "object",
                required: ["isComplex", "pagesWithColumns", "pagesWithTables"],
                properties: {
                  isComplex: { type: "boolean" },
                  pagesWithColumns: {
                    type: "array",
                    items: { type: "integer", minimum: 1 },
                  },
                  pagesWithTables: {
                    type: "array",
                    items: { type: "integer", minimum: 1 },
                  },
                },
              },
            },
          },
          meta: {
            allOf: [
              { $ref: "#/components/schemas/ResponseMeta" },
              {
                type: "object",
                required: ["filename"],
                properties: { filename: { type: "string" } },
              },
            ],
          },
        },
      },
      ResponseMeta: {
        type: "object",
        required: ["requestId"],
        properties: { requestId: { type: "string" } },
      },
    },
  },
} as const;
