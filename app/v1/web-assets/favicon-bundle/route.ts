import {
  IMAGE_EXTENSIONS,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
} from "@/lib/api/images/service";
import {
  getOptionalFormValue,
  readMultipartFormData,
  readUploadedFile,
} from "@/lib/api/shared/files";
import { handleApiRequest } from "@/lib/api/shared/http";
import { parseInput } from "@/lib/api/shared/validation";
import { faviconBundleOptionsSchema } from "@/lib/api/web-assets/schema";
import { generateFaviconBundle } from "@/lib/api/web-assets/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = (request: Request): Promise<Response> =>
  handleApiRequest(request, async () => {
    const formData = await readMultipartFormData(
      request,
      MAX_IMAGE_BYTES + 1024 * 1024
    );
    const file = await readUploadedFile(formData, {
      allowedExtensions: IMAGE_EXTENSIONS,
      allowedMimeTypes: IMAGE_MIME_TYPES,
      maxBytes: MAX_IMAGE_BYTES,
    });
    const options = parseInput(faviconBundleOptionsSchema, {
      backgroundColor: getOptionalFormValue(formData, "backgroundColor"),
      name: getOptionalFormValue(formData, "name"),
      shortName: getOptionalFormValue(formData, "shortName"),
      themeColor: getOptionalFormValue(formData, "themeColor"),
    });
    const bundle = await generateFaviconBundle(file.bytes, options);

    return new Response(Uint8Array.from(bundle.bytes).buffer, {
      headers: {
        "Content-Disposition": `attachment; filename="${bundle.filename}"`,
        "Content-Type": bundle.mimeType,
        "X-Bundle-File-Count": String(bundle.files.length),
      },
    });
  });
