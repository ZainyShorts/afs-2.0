// ─── Generic fetch wrapper ────────────────────────────────────────────────────

export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res  = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? json.error ?? "Something went wrong.")
  return (json.data ?? json) as T
}