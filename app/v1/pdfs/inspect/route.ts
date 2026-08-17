import {
  inspectPdf,
  MAX_PDF_BYTES,
  PDF_EXTENSIONS,
  PDF_MIME_TYPES,
} from "@/lib/api/pdf/service";
import {
  readMultipartFormData,
  readUploadedFile,
} from "@/lib/api/shared/files";
import { handleApiRequest, jsonResponse } from "@/lib/api/shared/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = (request: Request): Promise<Response> =>
  handleApiRequest(request, async (requestId) => {
    const formData = await readMultipartFormData(
      request,
      MAX_PDF_BYTES + 1024 * 1024
    );
    const file = await readUploadedFile(formData, {
      allowedExtensions: PDF_EXTENSIONS,
      allowedMimeTypes: PDF_MIME_TYPES,
      maxBytes: MAX_PDF_BYTES,
    });
    const inspection = await inspectPdf(file.bytes);

    return jsonResponse({
      data: inspection,
      meta: { requestId },
    });
  });
