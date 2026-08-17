import sharp, { type FitEnum } from "sharp";
import { ToolError } from "../shared/tool-error";
import type { ImageOptimizationOptions } from "./schema";

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 40_000_000;

export const IMAGE_EXTENSIONS = [
  ".avif",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".svg",
  ".tif",
  ".tiff",
  ".webp",
];

export const IMAGE_MIME_TYPES = [
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/svg+xml",
  "image/tiff",
  "image/webp",
];

const OUTPUT_MIME_TYPES = {
  avif: "image/avif",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

const OUTPUT_EXTENSIONS = {
  avif: "avif",
  jpeg: "jpg",
  png: "png",
  webp: "webp",
} as const;

const FILENAME_EXTENSION_PATTERN = /\.[^.]+$/;
const FILENAME_UNSAFE_PATTERN = /[^a-zA-Z0-9_-]+/g;
const FILENAME_TRIM_PATTERN = /^-+|-+$/g;
const SVG_ROOT_PATTERN = /<svg\b/i;
const UNSUPPORTED_IMAGE_ERROR_PATTERN =
  /unsupported image format|Input buffer contains unsupported/i;
const PIXEL_LIMIT_ERROR_PATTERN = /pixel limit|exceeds pixel limit/i;

const SVG_BLOCKED_CONTENT = [
  /<!doctype/i,
  /<!entity/i,
  /<script\b/i,
  /<foreignObject\b/i,
  /@import/i,
  /(?:href|xlink:href)\s*=\s*["'](?!#|data:image\/(?:png|jpeg|gif|webp);base64,)/i,
  /url\(\s*["']?(?!#|data:image\/)/i,
];

export interface OptimizedImage {
  bytes: Uint8Array;
  filename: string;
  format: ImageOptimizationOptions["format"];
  height: number;
  mimeType: string;
  originalBytes: number;
  outputBytes: number;
  savingsPercent: number;
  width: number;
}

const sanitizeFilenameBase = (filename: string): string => {
  const withoutExtension = filename.replace(FILENAME_EXTENSION_PATTERN, "");
  const sanitized = withoutExtension
    .normalize("NFKD")
    .replace(FILENAME_UNSAFE_PATTERN, "-")
    .replace(FILENAME_TRIM_PATTERN, "")
    .slice(0, 80);
  return sanitized || "image";
};

const assertSelfContainedSvg = (bytes: Uint8Array): void => {
  const decoder = new TextDecoder();
  const prefix = decoder.decode(bytes.subarray(0, 4096));
  if (!SVG_ROOT_PATTERN.test(prefix)) {
    return;
  }

  const source = decoder.decode(bytes);
  if (SVG_BLOCKED_CONTENT.some((pattern) => pattern.test(source))) {
    throw new ToolError(
      "INVALID_INPUT",
      "SVG uploads must be self-contained and cannot include scripts, entities, foreign objects, or external references."
    );
  }
};

export const getValidatedImageInput = (bytes: Uint8Array): Buffer => {
  if (bytes.byteLength === 0) {
    throw new ToolError("INVALID_INPUT", "The image is empty.");
  }
  if (bytes.byteLength > MAX_IMAGE_BYTES) {
    throw new ToolError(
      "FILE_TOO_LARGE",
      "The image must be 20 MB or smaller."
    );
  }
  assertSelfContainedSvg(bytes);
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
};

export const toImageToolError = (
  error: unknown,
  fallbackMessage = "The image could not be processed."
): ToolError => {
  if (error instanceof ToolError) {
    return error;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (UNSUPPORTED_IMAGE_ERROR_PATTERN.test(message)) {
    return new ToolError(
      "UNSUPPORTED_MEDIA_TYPE",
      "The uploaded image format is not supported.",
      { cause: error }
    );
  }
  if (PIXEL_LIMIT_ERROR_PATTERN.test(message)) {
    return new ToolError(
      "INVALID_INPUT",
      "The image exceeds the 40 megapixel processing limit.",
      { cause: error }
    );
  }
  return new ToolError("PROCESSING_FAILED", fallbackMessage, { cause: error });
};

export const optimizeImage = async (
  bytes: Uint8Array,
  filename: string,
  options: ImageOptimizationOptions
): Promise<OptimizedImage> => {
  const input = getValidatedImageInput(bytes);

  try {
    const metadata = await sharp(input, {
      failOn: "warning",
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).metadata();

    if (!(metadata.width && metadata.height && metadata.format)) {
      throw new ToolError(
        "UNSUPPORTED_MEDIA_TYPE",
        "The uploaded image has no readable dimensions."
      );
    }

    let pipeline = sharp(input, {
      failOn: "warning",
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).rotate();

    if (options.width || options.height) {
      pipeline = pipeline.resize({
        width: options.width,
        height: options.height,
        fit: options.fit as keyof FitEnum,
        withoutEnlargement: options.withoutEnlargement,
        background: options.background ?? "#00000000",
      });
    }

    if (options.format === "jpeg") {
      pipeline = pipeline
        .flatten({ background: options.background ?? "#ffffff" })
        .jpeg({ quality: options.quality, mozjpeg: true });
    } else if (options.format === "png") {
      pipeline = pipeline.png({
        compressionLevel: 9,
        quality: options.quality,
      });
    } else if (options.format === "avif") {
      pipeline = pipeline.avif({ quality: options.quality, effort: 4 });
    } else {
      pipeline = pipeline.webp({ quality: options.quality, effort: 4 });
    }

    const output = await pipeline.toBuffer({ resolveWithObject: true });
    const outputBytes = output.data.byteLength;
    const savingsPercent =
      Math.round((1 - outputBytes / bytes.byteLength) * 10_000) / 100;

    return {
      bytes: new Uint8Array(output.data),
      filename: `${sanitizeFilenameBase(filename)}.${OUTPUT_EXTENSIONS[options.format]}`,
      format: options.format,
      mimeType: OUTPUT_MIME_TYPES[options.format],
      width: output.info.width,
      height: output.info.height,
      originalBytes: bytes.byteLength,
      outputBytes,
      savingsPercent,
    };
  } catch (error) {
    throw toImageToolError(error);
  }
};
