// @vitest-environment node

import JSZip from "jszip";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { imageOptimizationOptionsSchema } from "@/lib/api/images/schema";
import { optimizeImage } from "@/lib/api/images/service";
import type { ToolError } from "@/lib/api/shared/tool-error";
import { faviconBundleOptionsSchema } from "@/lib/api/web-assets/schema";
import { generateFaviconBundle } from "@/lib/api/web-assets/service";

const createSourcePng = async (): Promise<Uint8Array> =>
  new Uint8Array(
    await sharp({
      create: {
        width: 64,
        height: 32,
        channels: 4,
        background: "#e64637",
      },
    })
      .png()
      .toBuffer()
  );

describe("image API services", () => {
  it("resizes and converts an image to WebP", async () => {
    const result = await optimizeImage(
      await createSourcePng(),
      "source.png",
      imageOptimizationOptionsSchema.parse({
        format: "webp",
        width: 32,
      })
    );

    expect(result.mimeType).toBe("image/webp");
    expect(result.filename).toBe("source.webp");
    expect(result.width).toBe(32);
    expect(result.height).toBe(16);
    expect(result.outputBytes).toBeGreaterThan(0);
  });

  it("generates a complete favicon bundle", async () => {
    const bundle = await generateFaviconBundle(
      await createSourcePng(),
      faviconBundleOptionsSchema.parse({
        name: "LocalForge",
        shortName: "Forge",
        themeColor: "#101010",
        backgroundColor: "#ffffff",
      })
    );
    const zip = await JSZip.loadAsync(bundle.bytes);

    expect(Object.keys(zip.files).sort()).toEqual(
      [
        "android-chrome-192x192.png",
        "android-chrome-512x512.png",
        "apple-touch-icon.png",
        "favicon-16x16.png",
        "favicon-32x32.png",
        "favicon-links.html",
        "favicon.ico",
        "site.webmanifest",
      ].sort()
    );
    const manifest = await zip.file("site.webmanifest")?.async("string");
    expect(manifest).toContain('"name": "LocalForge"');
    expect(bundle.files).toHaveLength(8);
  });

  it("rejects SVGs with active content", async () => {
    const unsafeSvg = new TextEncoder().encode(
      `<svg xmlns="http://www.w3.org/2000/svg"><desc>${"safe padding".repeat(1000)}</desc><script>alert(1)</script></svg>`
    );

    await expect(
      optimizeImage(
        unsafeSvg,
        "unsafe.svg",
        imageOptimizationOptionsSchema.parse({})
      )
    ).rejects.toMatchObject({
      code: "INVALID_INPUT",
    } satisfies Partial<ToolError>);
  });
});
