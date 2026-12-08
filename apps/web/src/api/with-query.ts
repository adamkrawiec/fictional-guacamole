type QueryValue = string | number | null | undefined;

export function withQuery(path: string, params: Record<string, QueryValue>) {
  const url = new URL(path, "http://relative");
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== "") url.searchParams.set(key, String(value));
  }
  return `${url.pathname}${url.search}`;
}
