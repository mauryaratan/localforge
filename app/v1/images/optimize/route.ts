import { imageOptimizationOptionsSchema } from "@/lib/api/images/schema";
import {
  IMAGE_EXTENSIONS,
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  optimizeImage,
} from "@/lib/api/images/service";
import {
  getOptionalFormValue,
  readMultipartFormData,
  readUploadedFile,
} from "@/lib/api/shared/files";
import { handleApiRequest } from "@/lib/api/shared/http";
import { parseInput } from "@/lib/api/shared/validation";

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
    const options = parseInput(imageOptimizationOptionsSchema, {
      background: getOptionalFormValue(formData, "background"),
      fit: getOptionalFormValue(formData, "fit"),
      format: getOptionalFormValue(formData, "format"),
      height: getOptionalFormValue(formData, "height"),
      quality: getOptionalFormValue(formData, "quality"),
      width: getOptionalFormValue(formData, "width"),
      withoutEnlargement: getOptionalFormValue(formData, "withoutEnlargement"),
    });
    const result = await optimizeImage(file.bytes, file.filename, options);

    return new Response(Uint8Array.from(result.bytes).buffer, {
      headers: {
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Content-Type": result.mimeType,
        "X-Image-Height": String(result.height),
        "X-Image-Original-Bytes": String(result.originalBytes),
        "X-Image-Output-Bytes": String(result.outputBytes),
        "X-Image-Savings-Percent": String(result.savingsPercent),
        "X-Image-Width": String(result.width),
      },
    });
  });
