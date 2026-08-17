import { randomUUID } from "node:crypto";
import { ToolError, type ToolErrorCode } from "./tool-error";

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._:-]{1,128}$/;

interface ProblemDetails {
  detail: string;
  instance: string;
  requestId: string;
  status: number;
  title: string;
  type: string;
}

interface ErrorDescriptor {
  status: number;
  title: string;
  type: string;
}

const TOOL_ERROR_DESCRIPTORS: Record<ToolErrorCode, ErrorDescriptor> = {
  FILE_TOO_LARGE: {
    status: 413,
    title: "File Too Large",
    type: "file-too-large",
  },
  INVALID_INPUT: {
    status: 422,
    title: "Invalid Input",
    type: "invalid-input",
  },
  OCR_REQUIRED: {
    status: 422,
    title: "OCR Required",
    type: "ocr-required",
  },
  PROCESSING_FAILED: {
    status: 422,
    title: "Processing Failed",
    type: "processing-failed",
  },
  UNSUPPORTED_MEDIA_TYPE: {
    status: 415,
    title: "Unsupported Media Type",
    type: "unsupported-media-type",
  },
};

export class ApiRequestError extends Error {
  readonly status: number;
  readonly title: string;
  readonly type: string;

  constructor(status: number, type: string, title: string, detail: string) {
    super(detail);
    this.name = "ApiRequestError";
    this.status = status;
    this.title = title;
    this.type = type;
  }
}

const getRequestId = (request: Request): string => {
  const providedRequestId = request.headers.get("x-request-id")?.trim();
  if (providedRequestId && REQUEST_ID_PATTERN.test(providedRequestId)) {
    return providedRequestId;
  }
  return `req_${randomUUID()}`;
};

const addResponseHeaders = (
  response: Response,
  requestId: string
): Response => {
  response.headers.set("X-Request-Id", requestId);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Cache-Control", "no-store");
  return response;
};

export const jsonResponse = (
  data: unknown,
  init: ResponseInit = {}
): Response => {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json; charset=utf-8");
  }
  return new Response(JSON.stringify(data), { ...init, headers });
};

const toProblemDetails = (
  request: Request,
  requestId: string,
  error: unknown
): ProblemDetails => {
  if (error instanceof ApiRequestError) {
    return {
      type: `https://localforge.app/errors/${error.type}`,
      title: error.title,
      status: error.status,
      detail: error.message,
      instance: new URL(request.url).pathname,
      requestId,
    };
  }

  if (error instanceof ToolError) {
    const descriptor = TOOL_ERROR_DESCRIPTORS[error.code];
    return {
      type: `https://localforge.app/errors/${descriptor.type}`,
      title: descriptor.title,
      status: descriptor.status,
      detail: error.message,
      instance: new URL(request.url).pathname,
      requestId,
    };
  }

  process.stderr.write(
    `${JSON.stringify({
      level: "error",
      message: "Unhandled LocalForge API error",
      requestId,
      error: error instanceof Error ? error.message : String(error),
    })}\n`
  );

  return {
    type: "https://localforge.app/errors/internal-error",
    title: "Internal Server Error",
    status: 500,
    detail: "The request could not be completed.",
    instance: new URL(request.url).pathname,
    requestId,
  };
};

export const handleApiRequest = async (
  request: Request,
  handler: (requestId: string) => Promise<Response>
): Promise<Response> => {
  const requestId = getRequestId(request);

  try {
    return addResponseHeaders(await handler(requestId), requestId);
  } catch (error) {
    const problem = toProblemDetails(request, requestId, error);
    return addResponseHeaders(
      jsonResponse(problem, {
        status: problem.status,
        headers: { "Content-Type": "application/problem+json" },
      }),
      requestId
    );
  }
};
