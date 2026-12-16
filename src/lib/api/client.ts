import { z } from "zod";

/** Error thrown for any failed API call; `code` mirrors the server's error codes. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const errorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

type ApiGetOptions = { signal?: AbortSignal };

/**
 * GET a JSON endpoint of this app and validate the response with `schema`.
 * Failures are normalized into `ApiError`; aborts are re-thrown untouched so
 * TanStack Query can cancel quietly.
 */
export async function apiGet<TSchema extends z.ZodType>(
  path: string,
  schema: TSchema,
  options: ApiGetOptions = {},
): Promise<z.output<TSchema>> {
  let response: Response;

  try {
    response = await fetch(path, {
      headers: { Accept: "application/json" },
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }
    throw new ApiError(0, "NETWORK_ERROR", "Unable to reach the server.");
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const parsedError = errorBodySchema.safeParse(body);

    throw new ApiError(
      response.status,
      parsedError.success ? parsedError.data.error.code : "UNKNOWN_ERROR",
      parsedError.success
        ? parsedError.data.error.message
        : `Request failed with status ${response.status}.`,
      parsedError.success ? parsedError.data.error.details : undefined,
    );
  }

  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    throw new ApiError(
      response.status,
      "INVALID_RESPONSE",
      "The server returned an unexpected response.",
      parsed.error.issues,
    );
  }

  return parsed.data;
}

/** Retry once for network/5xx failures; never retry 4xx (the request is wrong). */
export function shouldRetryQuery(failureCount: number, error: unknown) {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }

  return failureCount < 1;
}
