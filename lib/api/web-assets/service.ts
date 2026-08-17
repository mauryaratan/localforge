import JSZip from "jszip";
import sharp from "sharp";
import { generateHtmlCode, generateManifest } from "@/lib/favicon-maker";
import {
  getValidatedImageInput,
  MAX_IMAGE_PIXELS,
  toImageToolError,
} from "../images/service";
import { ToolError } from "../shared/tool-error";
import type { FaviconBundleOptions } from "./schema";

const PNG_SIZES = [
  { filename: "favicon-16x16.png", size: 16 },
  { filename: "favicon-32x32.png", size: 32 },
  { filename: "apple-touch-icon.png", size: 180 },
  { filename: "android-chrome-192x192.png", size: 192 },
  { filename: "android-chrome-512x512.png", size: 512 },
] as const;

const ICO_SIZES = [16, 32, 48] as const;
const ICO_HEADER_BYTES = 6;
const ICO_ENTRY_BYTES = 16;

export interface FaviconBundle {
  bytes: Uint8Array;
  filename: string;
  files: Array<{ bytes: number; name: string }>;
  mimeType: "application/zip";
}

const createSquarePng = async (input: Buffer, size: number): Promise<Buffer> =>
  sharp(input, {
    failOn: "warning",
    limitInputPixels: MAX_IMAGE_PIXELS,
  })
    .rotate()
    .resize(size, size, {
      fit: "contain",
      background: "#00000000",
      withoutEnlargement: false,
    })
    .png({ compressionLevel: 9 })
    .toBuffer();

const createIco = (images: Array<{ bytes: Buffer; size: number }>): Buffer => {
  const sortedImages = [...images].sort(
    (first, second) => second.size - first.size
  );
  const directoryBytes =
    ICO_HEADER_BYTES + sortedImages.length * ICO_ENTRY_BYTES;
  const output = Buffer.alloc(
    directoryBytes +
      sortedImages.reduce((total, image) => total + image.bytes.length, 0)
  );

  output.writeUInt16LE(0, 0);
  output.writeUInt16LE(1, 2);
  output.writeUInt16LE(sortedImages.length, 4);

  let imageOffset = directoryBytes;
  sortedImages.forEach((image, index) => {
    const entryOffset = ICO_HEADER_BYTES + index * ICO_ENTRY_BYTES;
    const encodedSize = image.size >= 256 ? 0 : image.size;
    output.writeUInt8(encodedSize, entryOffset);
    output.writeUInt8(encodedSize, entryOffset + 1);
    output.writeUInt8(0, entryOffset + 2);
    output.writeUInt8(0, entryOffset + 3);
    output.writeUInt16LE(1, entryOffset + 4);
    output.writeUInt16LE(32, entryOffset + 6);
    output.writeUInt32LE(image.bytes.length, entryOffset + 8);
    output.writeUInt32LE(imageOffset, entryOffset + 12);
    image.bytes.copy(output, imageOffset);
    imageOffset += image.bytes.length;
  });

  return output;
};

export const generateFaviconBundle = async (
  bytes: Uint8Array,
  options: FaviconBundleOptions
): Promise<FaviconBundle> => {
  const input = getValidatedImageInput(bytes);

  try {
    const metadata = await sharp(input, {
      failOn: "warning",
      limitInputPixels: MAX_IMAGE_PIXELS,
    }).metadata();
    if (!(metadata.width && metadata.height)) {
      throw new ToolError(
        "UNSUPPORTED_MEDIA_TYPE",
        "The uploaded image has no readable dimensions."
      );
    }

    const pngEntries = await Promise.all(
      PNG_SIZES.map(async ({ filename, size }) => ({
        filename,
        bytes: await createSquarePng(input, size),
      }))
    );
    const icoEntries = await Promise.all(
      ICO_SIZES.map(async (size) => ({
        size,
        bytes: await createSquarePng(input, size),
      }))
    );
    const ico = createIco(icoEntries);
    const manifest = generateManifest(
      options.name,
      options.shortName,
      options.themeColor,
      options.backgroundColor
    );
    const html = `${generateHtmlCode()}\n<link rel="icon" href="/favicon.ico" sizes="any">`;

    const zip = new JSZip();
    for (const entry of pngEntries) {
      zip.file(entry.filename, entry.bytes);
    }
    zip.file("favicon.ico", ico);
    zip.file("site.webmanifest", manifest);
    zip.file("favicon-links.html", html);

    const archive = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 9 },
    });
    const files = [
      ...pngEntries.map((entry) => ({
        name: entry.filename,
        bytes: entry.bytes.byteLength,
      })),
      { name: "favicon.ico", bytes: ico.byteLength },
      { name: "site.webmanifest", bytes: Buffer.byteLength(manifest) },
      { name: "favicon-links.html", bytes: Buffer.byteLength(html) },
    ];

    return {
      bytes: new Uint8Array(archive),
      files,
      filename: "favicon-bundle.zip",
      mimeType: "application/zip",
    };
  } catch (error) {
    throw toImageToolError(error, "The favicon bundle could not be generated.");
  }
};
