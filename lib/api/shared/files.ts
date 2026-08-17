import { ApiRequestError } from "./http";
import { ToolError } from "./tool-error";

const WHITESPACE_PATTERN = /\s/g;
const BASE64_PATTERN = /^[a-zA-Z0-9+/]*={0,2}$/;

interface ReadMultipartFileOptions {
  allowedExtensions: string[];
  allowedMimeTypes: string[];
  fieldName?: string;
  maxBytes: number;
}

export interface UploadedFile {
  bytes: Uint8Array;
  filename: string;
  mimeType: string;
}

const normalizeExtension = (filename: string): string => {
  const lastDotIndex = filename.lastIndexOf(".");
  return lastDotIndex === -1 ? "" : filename.slice(lastDotIndex).toLowerCase();
};

export const readMultipartFormData = async (
  request: Request,
  maxBodyBytes?: number
): Promise<FormData> => {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    throw new ApiRequestError(
      415,
      "multipart-required",
      "Multipart Form Data Required",
      "Send the file using multipart/form-data."
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (
    maxBodyBytes &&
    Number.isFinite(contentLength) &&
    contentLength > maxBodyBytes
  ) {
    throw new ToolError(
      "FILE_TOO_LARGE",
      `The multipart request must be ${Math.floor(maxBodyBytes / 1024 / 1024)} MB or smaller.`
    );
  }

  try {
    return await request.formData();
  } catch {
    throw new ApiRequestError(
      400,
      "malformed-multipart",
      "Malformed Multipart Body",
      "The multipart request body could not be parsed."
    );
  }
};

export const readUploadedFile = async (
  formData: FormData,
  options: ReadMultipartFileOptions
): Promise<UploadedFile> => {
  const fieldName = options.fieldName ?? "file";
  const value = formData.get(fieldName);

  if (!value || typeof value === "string") {
    throw new ApiRequestError(
      422,
      "file-required",
      "File Required",
      `Provide a file in the '${fieldName}' form field.`
    );
  }

  if (value.size === 0) {
    throw new ToolError("INVALID_INPUT", "The uploaded file is empty.");
  }

  if (value.size > options.maxBytes) {
    throw new ToolError(
      "FILE_TOO_LARGE",
      `The uploaded file must be ${Math.floor(options.maxBytes / 1024 / 1024)} MB or smaller.`
    );
  }

  const mimeType = value.type.toLowerCase();
  const extension = normalizeExtension(value.name);
  const hasAllowedMimeType = options.allowedMimeTypes.includes(mimeType);
  const hasAllowedExtension = options.allowedExtensions.includes(extension);

  if (!(hasAllowedMimeType || hasAllowedExtension)) {
    throw new ToolError(
      "UNSUPPORTED_MEDIA_TYPE",
      `The uploaded file type '${mimeType || extension || "unknown"}' is not supported.`
    );
  }

  return {
    bytes: new Uint8Array(await value.arrayBuffer()),
    filename: value.name || "upload",
    mimeType: mimeType || "application/octet-stream",
  };
};

export const decodeBase64File = (
  value: string,
  maxBytes: number
): Uint8Array => {
  const normalized = value.replace(WHITESPACE_PATTERN, "");
  const estimatedBytes = Math.floor((normalized.length * 3) / 4);

  if (estimatedBytes > maxBytes) {
    throw new ToolError(
      "FILE_TOO_LARGE",
      `The decoded file must be ${Math.floor(maxBytes / 1024 / 1024)} MB or smaller.`
    );
  }

  if (!(normalized && BASE64_PATTERN.test(normalized))) {
    throw new ToolError("INVALID_INPUT", "The file data is not valid base64.");
  }

  const decoded = Buffer.from(normalized, "base64");
  if (decoded.length === 0) {
    throw new ToolError("INVALID_INPUT", "The decoded file is empty.");
  }

  if (decoded.length > maxBytes) {
    throw new ToolError(
      "FILE_TOO_LARGE",
      `The decoded file must be ${Math.floor(maxBytes / 1024 / 1024)} MB or smaller.`
    );
  }

  return new Uint8Array(decoded);
};

export const getOptionalFormValue = (
  formData: FormData,
  fieldName: string
): string | undefined => {
  const value = formData.get(fieldName);
  if (typeof value !== "string") {
    return;
  }
  const trimmedValue = value.trim();
  return trimmedValue || undefined;
};
