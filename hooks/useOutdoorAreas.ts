import { useState, useCallback } from "react"
import type { OutdoorAreaDoc, OutdoorAreaFormData, OutdoorAreaType } from "@/lib/models/outdoor-areas"

interface Pagination {
  total: number
  page:  number
  pages: number
  limit: number
}

const DEFAULT_PAGINATION: Pagination = { total: 0, page: 1, pages: 1, limit: 50 }

export function useOutdoorAreas() {
  const [areas,      setAreas]      = useState<OutdoorAreaDoc[]>([])
  const [pagination, setPagination] = useState<Pagination>(DEFAULT_PAGINATION)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState<string | null>(null)

  const fetchAreas = useCallback(async (
    filters: { type?: OutdoorAreaType; search?: string } = {},
    page  = 1,
    limit = 50,
  ) => {
    setLoading(true); setError(null)
    try {
      const sp = new URLSearchParams()
      if (filters.type)   sp.set("type",   filters.type)
      if (filters.search) sp.set("search", filters.search)
      sp.set("page",  String(page))
      sp.set("limit", String(limit))

      const res  = await fetch(`/api/outdoor-areas?${sp}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch")

      setAreas(json.data.map((d: any) => ({ ...d, _id: String(d._id) })))
      setPagination(json.pagination)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const createArea = useCallback(async (data: OutdoorAreaFormData) => {
    const res  = await fetch("/api/outdoor-areas", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to create")
    setAreas(prev => [...prev, { ...json, _id: String(json._id) }])
    setPagination(prev => ({ ...prev, total: prev.total + 1 }))
    return json
  }, [])

  const updateArea = useCallback(async (id: string, data: OutdoorAreaFormData) => {
    const res  = await fetch(`/api/outdoor-areas/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to update")
    setAreas(prev => prev.map(a => a._id === id ? { ...json, _id: String(json._id) } : a))
    return json
  }, [])

  const deleteArea = useCallback(async (id: string) => {
    const res  = await fetch(`/api/outdoor-areas/${id}`, { method: "DELETE" })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to delete")
    setAreas(prev => prev.filter(a => a._id !== id))
    setPagination(prev => ({ ...prev, total: Math.max(0, prev.total - 1) }))
  }, [])

  return { areas, pagination, loading, error, fetchAreas, createArea, updateArea, deleteArea }
}