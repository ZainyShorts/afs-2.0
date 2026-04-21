const cache = new Map<string, unknown[]>()

async function apiFetch(path: string): Promise<unknown> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path} → ${res.status}`)
  return res.json()
}

function unwrap(r: unknown): unknown[] {
  if (!r) return []
  if (Array.isArray(r)) return r
  const obj = r as Record<string, unknown>
  if (obj.locations && Array.isArray(obj.locations)) return obj.locations as unknown[]
  if (obj.data && Array.isArray(obj.data)) return obj.data as unknown[]
  return []
}

export async function cachedFetch(path: string): Promise<unknown[]> {
  if (cache.has(path)) return cache.get(path)!
  const raw = await apiFetch(path)
  const arr = unwrap(raw)
  cache.set(path, arr)
  return arr
} 
export async function fetchSupplierContacts(subCategoryId: string, search?: string): Promise<unknown[]> {
  try {
    const params = new URLSearchParams({ customerSubCategory: subCategoryId, limit: "100" })
    if (search) params.set("search", search)
    const data = await apiFetch(`/api/contacts?${params.toString()}`)
    const d = data as Record<string, unknown>
    return d.success ? (d.data as unknown[] ?? []) : (Array.isArray(data) ? data : [])
  } catch {
    return []
  }
}

export async function fetchRoomSubs(masterId: string): Promise<unknown[]> {
  const key = `/api/additional-rooms/subs?masterId=${masterId}`
  if (cache.has(key)) return cache.get(key)!
  try {
    const data = await apiFetch(`/api/additional-rooms/subs?masterId=${masterId}`)
    const d = data as Record<string, unknown>
    const arr: unknown[] = d.success ? (d.data as unknown[] ?? []) : (Array.isArray(data) ? data : [])
    cache.set(key, arr)
    return arr
  } catch {
    return []
  }
}

export async function fetchCustomerMasters(segmentId: string): Promise<unknown[]> {
  const key = `/api/customer-master-categories?parentId=${segmentId}`
  if (cache.has(key)) return cache.get(key)!
  try {
    const data = await apiFetch(`/api/customer-master-categories?parentId=${segmentId}`)
    const d = data as Record<string, unknown>
    const arr: unknown[] = d.success ? (d.data as unknown[] ?? []) : (Array.isArray(data) ? data : unwrap(data))
    cache.set(key, arr)
    return arr
  } catch {
    return []
  }
}

export async function fetchCustomerSubs(masterCategoryId: string): Promise<unknown[]> {
  const key = `/api/customer-sub-categories?parentId=${masterCategoryId}`
  if (cache.has(key)) return cache.get(key)!
  try {
    const data = await apiFetch(`/api/customer-sub-categories?parentId=${masterCategoryId}`)
    const d = data as Record<string, unknown>
    const arr: unknown[] = d.success ? (d.data as unknown[] ?? []) : (Array.isArray(data) ? data : unwrap(data))
    cache.set(key, arr)
    return arr
  } catch {
    return []
  }
}
