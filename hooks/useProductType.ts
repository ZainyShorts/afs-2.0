import { useState, useCallback } from "react"

// ─── Shared pagination shape ────────────────────────────────────
interface Pagination {
  total: number
  page:  number
  pages: number
  limit: number
}

// ══════════════════════════════════════════════════════════════
//  ASSET CLASS
// ══════════════════════════════════════════════════════════════
export interface AssetClass {
  _id:       string
  name:      string
  createdAt: string
  updatedAt: string
}

export function useAssetClasses() {
  const [assetClasses, setAssetClasses] = useState<AssetClass[]>([])
  const [pagination,   setPagination]   = useState<Pagination>({ total: 0, page: 1, pages: 1, limit: 50 })
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState<string | null>(null)

  const fetchAssetClasses = useCallback(async (search = "", page = 1, limit = 50) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (search) params.set("search", search)
      const res  = await fetch(`/api/property-asset-class?${params}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch asset classes")
      setAssetClasses(json.data)
      setPagination(json.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch ALL (no pagination) — used to populate dropdowns elsewhere
  const fetchAllAssetClasses = useCallback(async (): Promise<AssetClass[]> => {
    try {
      const res  = await fetch("/api/property-asset-class?limit=100&page=1")
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch")
      return json.data as AssetClass[]
    } catch {
      return []
    }
  }, [])

  const createAssetClass = useCallback(async (name: string) => {
    const res  = await fetch("/api/property-asset-class", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to create")
    setAssetClasses((prev) => [json, ...prev])
    setPagination((p)  => ({ ...p, total: p.total + 1 }))
    return json as AssetClass
  }, [])

  const updateAssetClass = useCallback(async (id: string, name: string) => {
    const res  = await fetch(`/api/property-asset-class/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ name }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to update")
    setAssetClasses((prev) => prev.map((a) => (a._id === id ? json : a)))
    return json as AssetClass
  }, [])

  const deleteAssetClass = useCallback(async (id: string) => {
    const res = await fetch(`/api/property-asset-class/${id}`, { method: "DELETE" })
    if (!res.ok) {
      const json = await res.json()
      throw new Error(json.error ?? "Failed to delete")
    }
    setAssetClasses((prev) => prev.filter((a) => a._id !== id))
    setPagination((p)  => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return {
    assetClasses,
    pagination,
    loading,
    error,
    fetchAssetClasses,
    fetchAllAssetClasses,
    createAssetClass,
    updateAssetClass,
    deleteAssetClass,
  }
}

// ══════════════════════════════════════════════════════════════
//  MASTER CATEGORY
// ══════════════════════════════════════════════════════════════
export interface MasterCategory {
  _id:           string
  name:          string
  assetClassId:  string
  assetClassName?: string
  createdAt:     string
  updatedAt:     string
}

export function useMasterCategories() {
  const [masterCategories, setMasterCategories] = useState<MasterCategory[]>([])
  const [pagination,       setPagination]       = useState<Pagination>({ total: 0, page: 1, pages: 1, limit: 50 })
  const [loading,          setLoading]          = useState(false)
  const [error,            setError]            = useState<string | null>(null)

  const fetchMasterCategories = useCallback(async (
    filters: { search?: string; assetClassId?: string } = {},
    page  = 1,
    limit = 50
  ) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (filters.search)       params.set("search",       filters.search)
      if (filters.assetClassId) params.set("assetClassId", filters.assetClassId)
      const res  = await fetch(`/api/property-master-category?${params}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch master categories")
      setMasterCategories(json.data)
      setPagination(json.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch ALL filtered by assetClassId — used to populate Sub Category dropdown
  const fetchAllByAssetClass = useCallback(async (assetClassId: string): Promise<MasterCategory[]> => {
    try {
      const params = new URLSearchParams({ limit: "100", page: "1", assetClassId })
      const res    = await fetch(`/api/property-master-category?${params}`)
      const json   = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch")
      return json.data as MasterCategory[]
    } catch {
      return []
    }
  }, [])

  const createMasterCategory = useCallback(async (data: { name: string; assetClassId: string }) => {
    const res  = await fetch("/api/property-master-category", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to create")
    setMasterCategories((prev) => [json, ...prev])
    setPagination((p)  => ({ ...p, total: p.total + 1 }))
    return json as MasterCategory
  }, [])

  const updateMasterCategory = useCallback(async (
    id:   string,
    data: { name: string; assetClassId: string }
  ) => {
    const res  = await fetch(`/api/property-master-category/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to update")
    // Re-fetch to get resolved assetClassName
    setMasterCategories((prev) => prev.map((m) => (m._id === id ? { ...m, ...json } : m)))
    return json as MasterCategory
  }, [])

  const deleteMasterCategory = useCallback(async (id: string) => {
    const res = await fetch(`/api/property-master-category/${id}`, { method: "DELETE" })
    if (!res.ok) {
      const json = await res.json()
      throw new Error(json.error ?? "Failed to delete")
    }
    setMasterCategories((prev) => prev.filter((m) => m._id !== id))
    setPagination((p)  => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return {
    masterCategories,
    pagination,
    loading,
    error,
    fetchMasterCategories,
    fetchAllByAssetClass,
    createMasterCategory,
    updateMasterCategory,
    deleteMasterCategory,
  }
}

// ══════════════════════════════════════════════════════════════
//  SUB CATEGORY
// ══════════════════════════════════════════════════════════════
export interface SubCategory {
  _id:               string
  name:              string
  masterCategoryId:  string
  masterCategoryName?: string
  assetClassId?:     string
  assetClassName?:   string
  createdAt:         string
  updatedAt:         string
}

export function useSubCategories() {
  const [subCategories, setSubCategories] = useState<SubCategory[]>([])
  const [pagination,    setPagination]    = useState<Pagination>({ total: 0, page: 1, pages: 1, limit: 50 })
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState<string | null>(null)

  const fetchSubCategories = useCallback(async (
    filters: { search?: string; masterCategoryId?: string; assetClassId?: string } = {},
    page  = 1,
    limit = 50
  ) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (filters.search)           params.set("search",           filters.search)
      if (filters.masterCategoryId) params.set("masterCategoryId", filters.masterCategoryId)
      if (filters.assetClassId)     params.set("assetClassId",     filters.assetClassId)
      const res  = await fetch(`/api/property-sub-category?${params}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch sub categories")
      setSubCategories(json.data)
      setPagination(json.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [])

  const createSubCategory = useCallback(async (data: { name: string; masterCategoryId: string }) => {
    const res  = await fetch("/api/property-sub-category", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to create")
    setSubCategories((prev) => [json, ...prev])
    setPagination((p)  => ({ ...p, total: p.total + 1 }))
    return json as SubCategory
  }, [])

  const updateSubCategory = useCallback(async (
    id:   string,
    data: { name: string; masterCategoryId: string }
  ) => {
    const res  = await fetch(`/api/property-sub-category/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to update")
    setSubCategories((prev) => prev.map((s) => (s._id === id ? { ...s, ...json } : s)))
    return json as SubCategory
  }, [])

  const deleteSubCategory = useCallback(async (id: string) => {
    const res = await fetch(`/api/property-sub-category/${id}`, { method: "DELETE" })
    if (!res.ok) {
      const json = await res.json()
      throw new Error(json.error ?? "Failed to delete")
    }
    setSubCategories((prev) => prev.filter((s) => s._id !== id))
    setPagination((p)  => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return {
    subCategories,
    pagination,
    loading,
    error,
    fetchSubCategories,
    createSubCategory,
    updateSubCategory,
    deleteSubCategory,
  }
}