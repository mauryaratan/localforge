import { z } from "zod";

export const pdfExtractionOptionsSchema = z.object({
  pages: z.string().trim().max(2000).optional(),
});

export type PdfExtractionOptionsInput = z.infer<
  typeof pdfExtractionOptionsSchema
>;
