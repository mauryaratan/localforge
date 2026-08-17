import { z } from "zod";

const optionalInteger = (minimum: number, maximum: number) =>
  z.preprocess((value) => {
    if (value === undefined || value === null || value === "") {
      return;
    }
    return typeof value === "number" ? value : Number(value);
  }, z.number().int().min(minimum).max(maximum).optional());

const optionalBoolean = z.preprocess((value) => {
  if (value === undefined || value === null || value === "") {
    return;
  }
  if (value === true || value === "true") {
    return true;
  }
  if (value === false || value === "false") {
    return false;
  }
  return value;
}, z.boolean().optional());

export const imageOptimizationOptionsSchema = z.object({
  background: z
    .string()
    .trim()
    .regex(/^#[\da-fA-F]{6}(?:[\da-fA-F]{2})?$/)
    .optional(),
  fit: z
    .enum(["contain", "cover", "fill", "inside", "outside"])
    .default("inside"),
  format: z.enum(["avif", "jpeg", "png", "webp"]).default("webp"),
  height: optionalInteger(1, 8192),
  quality: optionalInteger(1, 100).default(82),
  width: optionalInteger(1, 8192),
  withoutEnlargement: optionalBoolean.default(true),
});

export type ImageOptimizationOptions = z.infer<
  typeof imageOptimizationOptionsSchema
>;
