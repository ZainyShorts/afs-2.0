import { useState, useCallback } from "react"
import { UserFormData } from "@/lib/models/users"

export interface User {
  _id:        string
  firstName:  string
  lastName:   string
  email:      string
  phone:      string
  address:    string
  department: string
  status:     string
  createdAt:  string
  updatedAt:  string
}

interface Pagination {
  total: number
  page:  number
  pages: number
  limit: number
}

export function useUsers() {
  const [users,      setUsers]      = useState<User[]>([])
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, pages: 1, limit: 50 })
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState<string | null>(null)

  const fetchUsers = useCallback(async (
    filters: Record<string, string> = {},
    page  = 1,
    limit = 50
  ) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), ...filters })
      const res    = await fetch(`/api/users?${params}`)
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to fetch")
      const data = await res.json()
      setUsers(data.data)
      setPagination(data.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [])

  const createUser = useCallback(async (data: UserFormData) => {
    const res = await fetch("/api/users", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to create user")
    setUsers((prev) => [json, ...prev])
    setPagination((p) => ({ ...p, total: p.total + 1 }))
    return json
  }, [])

  const updateUser = useCallback(async (id: string, data: UserFormData) => {
    const res = await fetch(`/api/users/${id}`, {
      method:  "PUT",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? "Failed to update user")
    setUsers((prev) => prev.map((u) => (u._id === id ? json : u)))
    return json
  }, [])

  const deleteUserRecord = useCallback(async (id: string) => {
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" })
    if (!res.ok) throw new Error("Failed to delete user")
    setUsers((prev) => prev.filter((u) => u._id !== id))
    setPagination((p) => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return { users, pagination, loading, error, fetchUsers, createUser, updateUser, deleteUserRecord }
}