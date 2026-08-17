import { handleApiRequest, jsonResponse } from "@/lib/api/shared/http";

const CAPABILITIES = [
  "inspect_pdf",
  "extract_pdf_markdown",
  "optimize_image",
  "generate_web_asset_bundle",
];

export const dynamic = "force-dynamic";

export const GET = (request: Request): Promise<Response> =>
  handleApiRequest(request, async () =>
    jsonResponse({
      status: "ok",
      service: "localforge-api",
      version: "1.0.0",
      capabilities: CAPABILITIES,
    })
  );
