import { useState, useCallback } from "react"
import type { FurnishedStatusDoc, FurnishedStatusFormData } from "@/lib/models/furnished-status"

interface Pagination {
  total: number
  page:  number
  pages: number
  limit: number
}

const DEFAULT_PAGINATION: Pagination = { total: 0, page: 1, pages: 1, limit: 50 }

export function useFurnishedStatus() {
  const [statuses,   setStatuses]   = useState<FurnishedStatusDoc[]>([])
  const [pagination, setPagination] = useState<Pagination>(DEFAULT_PAGINATION)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState<string | null>(null)

  const fetchStatuses = useCallback(async (
    filters: { search?: string } = {},
    page  = 1,
    limit = 50,
  ) => {
    setLoading(true); setError(null)
    try {
      const sp = new URLSearchParams()
      if (filters.search) sp.set("search", filters.search)
      sp.set("page",  String(page))
      sp.set("limit", String(limit))

      const res  = await fetch(`/api/furnished-status?${sp}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch")

      setStatuses(json.data.map((d: any) => ({ ...d, _id: String(d._id) })))
      setPagination(json.pagination)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const createStatus = useCallback(async (data: FurnishedStatusFormData) => {
    const res  = await fetch("/api/furnished-status", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to create")
    setStatuses(prev => [...prev, { ...json, _id: String(json._id) }].sort((a, b) => a.name.localeCompare(b.name)))
    setPagination(prev => ({ ...prev, total: prev.total + 1 }))
    return json
  }, [])

  const updateStatus = useCallback(async (id: string, data: FurnishedStatusFormData) => {
    const res  = await fetch(`/api/furnished-status/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to update")
    setStatuses(prev =>
      prev.map(s => s._id === id ? { ...json, _id: String(json._id) } : s)
          .sort((a, b) => a.name.localeCompare(b.name))
    )
    return json
  }, [])

  const deleteStatus = useCallback(async (id: string) => {
    const res  = await fetch(`/api/furnished-status/${id}`, { method: "DELETE" })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to delete")
    setStatuses(prev => prev.filter(s => s._id !== id))
    setPagination(prev => ({ ...prev, total: Math.max(0, prev.total - 1) }))
  }, [])

  return { statuses, pagination, loading, error, fetchStatuses, createStatus, updateStatus, deleteStatus }
}