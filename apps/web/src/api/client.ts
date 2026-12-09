type QueryValue = string | number | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export function withQuery(path: string, params: QueryParams) {
  const url = new URL(path, "http://relative");
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== "") url.searchParams.set(key, String(value));
  }
  return `${url.pathname}${url.search}`;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly serverMessage?: string,
  ) {
    super(`API responded with ${status}`);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  params?: QueryParams;
  body?: unknown;
  signal?: AbortSignal;
};

const parse = async (res: Response) => {
  const text = await res.text();
  return text ? JSON.parse(text) : undefined;
};

export async function request<T>(
  path: string,
  { method = "GET", params = {}, body, signal }: RequestOptions = {},
): Promise<T> {
  const init: RequestInit = {};
  if (method !== "GET") init.method = method;
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  if (signal) init.signal = signal;

  const res = await fetch(withQuery(path, params), init);
  if (!res.ok) {
    const data: { error?: unknown } | undefined = await parse(res).catch(() => undefined);
    throw new ApiError(res.status, typeof data?.error === "string" ? data.error : undefined);
  }
  return parse(res);
}
