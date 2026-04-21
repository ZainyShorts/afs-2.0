import { useState, useCallback } from "react"

// ─── Types ────────────────────────────────────────────────────────
export interface InvestorType {
  _id: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface CustomerPurpose {
  _id: string
  name: string
  investorTypeId: string
  investorTypeName?: string
  createdAt: string
  updatedAt: string
}

export interface CustomerSubPurpose {
  _id: string
  name: string
  customerPurposeId: string
  customerPurposeName?: string
  investorTypeId?: string
  investorTypeName?: string
  createdAt: string
  updatedAt: string
}

interface Pagination { total: number; page: number; pages: number; limit: number }

const DEFAULT_PAG: Pagination = { total: 0, page: 1, pages: 1, limit: 50 }

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res  = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options })
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? json.message ?? "Request failed")
  return json as T
}

// ══════════════════════════════════════════════════════════════
//  INVESTOR TYPE HOOK
// ══════════════════════════════════════════════════════════════
export function useInvestorTypes() {
  const [investorTypes, setInvestorTypes] = useState<InvestorType[]>([])
  const [pagination,    setPagination]    = useState<Pagination>(DEFAULT_PAG)
  const [loading,       setLoading]       = useState(false)
  const [error,         setError]         = useState<string | null>(null)

  const fetchInvestorTypes = useCallback(async (search?: string, page = 1, limit = 50) => {
    setLoading(true); setError(null)
    try {
      const sp  = new URLSearchParams()
      if (search) sp.set("search", search)
      sp.set("page",  String(page))
      sp.set("limit", String(limit))
      const res = await apiFetch<{ data: InvestorType[]; pagination: Pagination }>(`/api/investor-types?${sp}`)
      setInvestorTypes(res.data)
      setPagination(res.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch")
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchAllInvestorTypes = useCallback(async (): Promise<InvestorType[]> => {
    const res = await apiFetch<{ data: InvestorType[] }>("/api/investor-types?all=true&limit=1000")
    return res.data
  }, [])

  const createInvestorType = useCallback(async (name: string) => {
    const result = await apiFetch<InvestorType>("/api/investor-types", {
      method: "POST", body: JSON.stringify({ name }),
    })
    setInvestorTypes((prev) => [...prev, result].sort((a, b) => a.name.localeCompare(b.name)))
    setPagination((p) => ({ ...p, total: p.total + 1 }))
    return result
  }, [])

  const updateInvestorType = useCallback(async (id: string, name: string) => {
    const result = await apiFetch<InvestorType>(`/api/investor-types/${id}`, {
      method: "PATCH", body: JSON.stringify({ name }),
    })
    setInvestorTypes((prev) => prev.map((it) => (it._id === id ? (result as InvestorType) : it)))
    return result
  }, [])

  const deleteInvestorType = useCallback(async (id: string) => {
    await apiFetch(`/api/investor-types/${id}`, { method: "DELETE" })
    setInvestorTypes((prev) => prev.filter((it) => it._id !== id))
    setPagination((p) => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return { investorTypes, pagination, loading, error, fetchInvestorTypes, fetchAllInvestorTypes, createInvestorType, updateInvestorType, deleteInvestorType }
}

// ══════════════════════════════════════════════════════════════
//  CUSTOMER PURPOSE HOOK
// ══════════════════════════════════════════════════════════════
export function useCustomerPurposes() {
  const [customerPurposes, setCustomerPurposes] = useState<CustomerPurpose[]>([])
  const [pagination,       setPagination]       = useState<Pagination>(DEFAULT_PAG)
  const [loading,          setLoading]          = useState(false)
  const [error,            setError]            = useState<string | null>(null)

  const fetchCustomerPurposes = useCallback(async (
    filters: { search?: string; investorTypeId?: string } = {},
    page = 1,
    limit = 50
  ) => {
    setLoading(true); setError(null)
    try {
      const sp = new URLSearchParams()
      if (filters.search)         sp.set("search",         filters.search)
      if (filters.investorTypeId) sp.set("investorTypeId", filters.investorTypeId)
      sp.set("page", String(page)); sp.set("limit", String(limit))
      const res = await apiFetch<{ data: CustomerPurpose[]; pagination: Pagination }>(`/api/customer-purposes?${sp}`)
      setCustomerPurposes(res.data)
      setPagination(res.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch")
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchAllByInvestorType = useCallback(async (investorTypeId: string): Promise<CustomerPurpose[]> => {
    const res = await apiFetch<{ data: CustomerPurpose[] }>(`/api/customer-purposes?investorTypeId=${investorTypeId}&limit=1000`)
    return res.data
  }, [])

  const createCustomerPurpose = useCallback(async (data: { name: string; investorTypeId: string }) => {
    const result = await apiFetch<CustomerPurpose>("/api/customer-purposes", {
      method: "POST", body: JSON.stringify(data),
    })
    setCustomerPurposes((prev) => [...prev, result].sort((a, b) => a.name.localeCompare(b.name)))
    setPagination((p) => ({ ...p, total: p.total + 1 }))
    return result
  }, [])

  const updateCustomerPurpose = useCallback(async (id: string, data: { name: string; investorTypeId: string }) => {
    const result = await apiFetch<CustomerPurpose>(`/api/customer-purposes/${id}`, {
      method: "PATCH", body: JSON.stringify(data),
    })
    setCustomerPurposes((prev) => prev.map((cp) => (cp._id === id ? (result as CustomerPurpose) : cp)))
    return result
  }, [])

  const deleteCustomerPurpose = useCallback(async (id: string) => {
    await apiFetch(`/api/customer-purposes/${id}`, { method: "DELETE" })
    setCustomerPurposes((prev) => prev.filter((cp) => cp._id !== id))
    setPagination((p) => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return { customerPurposes, pagination, loading, error, fetchCustomerPurposes, fetchAllByInvestorType, createCustomerPurpose, updateCustomerPurpose, deleteCustomerPurpose }
}

// ══════════════════════════════════════════════════════════════
//  CUSTOMER SUB PURPOSE HOOK
// ══════════════════════════════════════════════════════════════
export function useCustomerSubPurposes() {
  const [customerSubPurposes, setCustomerSubPurposes] = useState<CustomerSubPurpose[]>([])
  const [pagination,          setPagination]          = useState<Pagination>(DEFAULT_PAG)
  const [loading,             setLoading]             = useState(false)
  const [error,               setError]               = useState<string | null>(null)

  const fetchCustomerSubPurposes = useCallback(async (
    filters: { search?: string; customerPurposeId?: string; investorTypeId?: string } = {},
    page = 1,
    limit = 50
  ) => {
    setLoading(true); setError(null)
    try {
      const sp = new URLSearchParams()
      if (filters.search)            sp.set("search",            filters.search)
      if (filters.customerPurposeId) sp.set("customerPurposeId", filters.customerPurposeId)
      if (filters.investorTypeId)    sp.set("investorTypeId",    filters.investorTypeId)
      sp.set("page", String(page)); sp.set("limit", String(limit))
      const res = await apiFetch<{ data: CustomerSubPurpose[]; pagination: Pagination }>(`/api/customer-sub-purposes?${sp}`)
      setCustomerSubPurposes(res.data)
      setPagination(res.pagination)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch")
    } finally {
      setLoading(false)
    }
  }, [])

  const createCustomerSubPurpose = useCallback(async (data: { name: string; customerPurposeId: string; investorTypeId?: string }) => {
    const result = await apiFetch<CustomerSubPurpose>("/api/customer-sub-purposes", {
      method: "POST", body: JSON.stringify(data),
    })
    setCustomerSubPurposes((prev) => [...prev, result].sort((a, b) => a.name.localeCompare(b.name)))
    setPagination((p) => ({ ...p, total: p.total + 1 }))
    return result
  }, [])

  const updateCustomerSubPurpose = useCallback(async (id: string, data: { name: string; customerPurposeId: string; investorTypeId?: string }) => {
    const result = await apiFetch<CustomerSubPurpose>(`/api/customer-sub-purposes/${id}`, {
      method: "PATCH", body: JSON.stringify(data),
    })
    setCustomerSubPurposes((prev) => prev.map((sp) => (sp._id === id ? (result as CustomerSubPurpose) : sp)))
    return result
  }, [])

  const deleteCustomerSubPurpose = useCallback(async (id: string) => {
    await apiFetch(`/api/customer-sub-purposes/${id}`, { method: "DELETE" })
    setCustomerSubPurposes((prev) => prev.filter((sp) => sp._id !== id))
    setPagination((p) => ({ ...p, total: Math.max(0, p.total - 1) }))
  }, [])

  return { customerSubPurposes, pagination, loading, error, fetchCustomerSubPurposes, createCustomerSubPurpose, updateCustomerSubPurpose, deleteCustomerSubPurpose }
}