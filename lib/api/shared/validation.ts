import type { z } from "zod";
import { ApiRequestError } from "./http";

export const parseInput = <Output>(
  schema: z.ZodType<Output>,
  input: unknown
): Output => {
  const result = schema.safeParse(input);
  if (result.success) {
    return result.data;
  }

  const issue = result.error.issues[0];
  const field = issue?.path.join(".");
  const detail = field
    ? `Invalid '${field}': ${issue.message}`
    : issue?.message || "The request values are invalid.";

  throw new ApiRequestError(
    422,
    "validation-error",
    "Validation Error",
    detail
  );
};
