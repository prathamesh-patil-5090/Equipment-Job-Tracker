export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export function handleApiError(error: unknown, fallback: string) {
  console.error(fallback, error instanceof Error ? error.message : error);
  return jsonError(fallback, 500);
}
