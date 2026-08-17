import { pdfExtractionOptionsSchema } from "@/lib/api/pdf/schema";
import {
  extractPdfMarkdown,
  MAX_PDF_BYTES,
  PDF_EXTENSIONS,
  PDF_MIME_TYPES,
  parsePdfPages,
} from "@/lib/api/pdf/service";
import {
  getOptionalFormValue,
  readMultipartFormData,
  readUploadedFile,
} from "@/lib/api/shared/files";
import { handleApiRequest, jsonResponse } from "@/lib/api/shared/http";
import { parseInput } from "@/lib/api/shared/validation";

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
    const input = parseInput(pdfExtractionOptionsSchema, {
      pages: getOptionalFormValue(formData, "pages"),
    });
    const extraction = await extractPdfMarkdown(file.bytes, {
      pages: parsePdfPages(input.pages),
    });

    return jsonResponse({
      data: extraction,
      meta: {
        filename: file.filename,
        requestId,
      },
    });
  });
