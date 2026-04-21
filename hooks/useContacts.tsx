// src/hooks/useContacts.ts
import { useState, useCallback, useRef } from "react"

// ─── Types ─────────────────────────────────────────────────────────────────────
export interface ContactFormData {
  customerSegment: string
  customerMasterCategory: string
  customerSubCategory: string
  companyName: string
  contactName: string
  designation: string
  decisionLevel: string
  market: string
  productFocus: string[]
  notes: string
  email: string
  mobile: string
  tel: string
  whatsApp: string
  website: string
  officeAddress: string
}

export interface Contact extends ContactFormData {
  _id: string
  createdAt?: string
  updatedAt?: string
}

export interface Pagination {
  total: number
  page: number
  pages: number
  limit: number
}

// ─── Hook ──────────────────────────────────────────────────────────────────────
export function useContacts() {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    pages: 1,
    limit: 50,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Remember the last fetch params so post-mutation refreshes use the same filters
  const lastFiltersRef = useRef<Record<string, string>>({})
  const lastPageRef = useRef(1)
  const lastLimitRef = useRef(50)

  // ── fetchContacts ────────────────────────────────────────────────────────────
  const fetchContacts = useCallback(
    async (
      filters: Record<string, string> = {},
      page = 1,
      limit = 50
    ) => {
      setLoading(true)
      setError(null)

      // Persist for refresh-after-mutation
      lastFiltersRef.current = filters
      lastPageRef.current = page
      lastLimitRef.current = limit

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          ...filters,
        })

        const res = await fetch(`/api/contacts?${params.toString()}`)
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to fetch contacts")
        }

        setContacts(json.data ?? [])  
        
        setPagination(
          json.pagination ?? { total: 0, page: 1, pages: 1, limit }
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to fetch contacts"
        setError(msg)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  // ── Helper: refresh with the last-used params ────────────────────────────────
  const refresh = useCallback(() => {
    return fetchContacts(
      lastFiltersRef.current,
      lastPageRef.current,
      lastLimitRef.current
    )
  }, [fetchContacts])

  // ── createContact ────────────────────────────────────────────────────────────
  const createContact = useCallback(
    async (data: ContactFormData): Promise<Contact> => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to create contact")
        }

        await refresh()
        return json.data
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create contact"
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  // ── updateContact ────────────────────────────────────────────────────────────
  const updateContact = useCallback(
    async (id: string, data: ContactFormData): Promise<Contact> => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/contacts/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to update contact")
        }

        await refresh()
        return json.data
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update contact"
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  // ── deleteContactRecord ──────────────────────────────────────────────────────
  const deleteContactRecord = useCallback(
    async (id: string): Promise<void> => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/contacts/${id}`, {
          method: "DELETE",
        })
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to delete contact")
        }

        await refresh()
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to delete contact"
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  return {
    contacts,
    pagination,
    loading,
    error,
    fetchContacts,
    createContact,
    updateContact,
    deleteContactRecord,
  }
}