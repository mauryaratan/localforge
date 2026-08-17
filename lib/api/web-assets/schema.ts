import { z } from "zod";

const hexColor = z.string().regex(/^#[\da-fA-F]{6}$/);

export const faviconBundleOptionsSchema = z.object({
  backgroundColor: hexColor.default("#ffffff"),
  name: z.string().trim().min(1).max(80).default("App"),
  shortName: z.string().trim().min(1).max(32).default("App"),
  themeColor: hexColor.default("#ffffff"),
});

export type FaviconBundleOptions = z.infer<typeof faviconBundleOptionsSchema>;
