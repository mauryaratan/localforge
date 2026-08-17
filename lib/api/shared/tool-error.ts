export type ToolErrorCode =
  | "FILE_TOO_LARGE"
  | "INVALID_INPUT"
  | "OCR_REQUIRED"
  | "PROCESSING_FAILED"
  | "UNSUPPORTED_MEDIA_TYPE";

export class ToolError extends Error {
  readonly code: ToolErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    code: ToolErrorCode,
    message: string,
    options: {
      cause?: unknown;
      details?: Record<string, unknown>;
    } = {}
  ) {
    super(message, { cause: options.cause });
    this.name = "ToolError";
    this.code = code;
    this.details = options.details;
  }
}
