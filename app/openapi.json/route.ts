import { openApiDocument } from "@/lib/api/openapi";

export const GET = (): Response =>
  Response.json(openApiDocument, {
    headers: {
      "Cache-Control": "public, max-age=300, stale-while-revalidate=3600",
    },
  });
