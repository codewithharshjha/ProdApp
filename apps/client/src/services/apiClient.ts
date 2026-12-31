export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type ApiRequestOptions = RequestInit & {
  /** Prefix for absolute URLs (e.g. when called from a server component). Empty = same origin. */
  baseUrl?: string;
  /** Message used when the response is not ok. */
  errorMessage?: string;
};

/**
 * Single place that performs HTTP calls for every backend service.
 * Service modules (product, order, payment, user) build on top of this.
 */
export async function apiRequest<T>(
  path: string,
  { baseUrl = "", errorMessage, headers, ...init }: ApiRequestOptions = {}
): Promise<T> {
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...headers },
  });

  if (!res.ok) {
    throw new ApiError(
      errorMessage ?? `Request failed with status ${res.status}`,
      res.status
    );
  }

  return (await res.json()) as T;
}
