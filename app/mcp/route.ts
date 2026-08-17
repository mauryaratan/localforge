import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createLocalForgeMcpServer } from "@/lib/api/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_MCP_REQUEST_BYTES = 40 * 1024 * 1024;

const jsonRpcError = (
  status: number,
  code: number,
  message: string
): Response =>
  Response.json(
    {
      jsonrpc: "2.0",
      error: { code, message },
      id: null,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    }
  );

export const POST = async (request: Request): Promise<Response> => {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_MCP_REQUEST_BYTES) {
    return jsonRpcError(413, -32_600, "MCP request exceeds the 40 MB limit.");
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    sessionIdGenerator: undefined,
  });
  const server = createLocalForgeMcpServer();

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  } catch (error) {
    process.stderr.write(
      `${JSON.stringify({
        level: "error",
        message: "Unhandled LocalForge MCP transport error",
        error: error instanceof Error ? error.message : String(error),
      })}\n`
    );
    return jsonRpcError(500, -32_603, "Internal MCP server error.");
  }
};

export const GET = (): Response =>
  jsonRpcError(405, -32_000, "Method not allowed. Use Streamable HTTP POST.");

export const DELETE = GET;

export const OPTIONS = (): Response =>
  new Response(null, {
    status: 204,
    headers: { Allow: "POST, OPTIONS" },
  });
