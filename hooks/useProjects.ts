import { useState, useCallback, useRef } from "react"

// ─── Types ─────────────────────────────────────────────────────────────────────
export interface ProjectFormData {
  masterLocationId: string      // ← NEW: _id of the linked Location document
  masterLocation: string
  projectName: string
  basement: number | string
  ground: number | string
  podium: number | string
  floors: number | string
  plotPermission1: string
  plotPermission2: string
  plotPermission3: string
  plotPermission4: string
  plotPermission5: string
  plotNumber: string
  far: number | string
  plotSizeSqFt: number | string
  plotBuaSqFt: number | string
  launchDate: string
  completionDate: string
  projectLegalStatus: string
  projectCompletionStatus: string
  salesStatus: string
  downPayment: number | string
  duringConstruction: number | string
  uponCompletion: number | string
  postHandover: number | string
  // ── Facilities / Amenities ──────────────────────────────────────────────────
  facilities: string[]
  facilityNames: string[]
  subFacilities: string[]
  subFacilityNames: string[]
  amenities: string[]
  amenityNames: string[]
  subAmenities: string[]
  subAmenityNames: string[]
  // ── Costs ───────────────────────────────────────────────────────────────────
  costPlotAed: number | string
  costConstructionAed: number | string
  costSellingAed: number | string
  costOtherAed: number | string
  costTotalAed: number | string
  costTotalPerSqFt: number | string
  developerName: string
}

export interface Project extends ProjectFormData {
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
export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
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

  // ── fetchProjects ────────────────────────────────────────────────────────────
  const fetchProjects = useCallback(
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

        const res = await fetch(`/api/projects?${params.toString()}`)
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to fetch projects")
        }

        setProjects(json.data ?? [])
        setPagination(
          json.pagination ?? { total: 0, page: 1, pages: 1, limit }
        )
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to fetch projects"
        setError(msg)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  // ── Helper: refresh with the last-used params ────────────────────────────────
  const refresh = useCallback(() => {
    return fetchProjects(
      lastFiltersRef.current,
      lastPageRef.current,
      lastLimitRef.current
    )
  }, [fetchProjects])

  // ── createProject ────────────────────────────────────────────────────────────
  const createProject = useCallback(
    async (data: ProjectFormData): Promise<Project> => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to create project")
        }

        await refresh()
        return json.data
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to create project"
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  // ── updateProject ────────────────────────────────────────────────────────────
  const updateProject = useCallback(
    async (id: string, data: ProjectFormData): Promise<Project> => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/projects/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        })
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to update project")
        }

        await refresh()
        return json.data
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update project"
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  // ── deleteProjectRecord ──────────────────────────────────────────────────────
  const deleteProjectRecord = useCallback(
    async (id: string): Promise<void> => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/projects/${id}`, {
          method: "DELETE",
        })
        const json = await res.json()

        if (!res.ok) {
          throw new Error(json.error || json.details || "Failed to delete project")
        }

        await refresh()
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to delete project"
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [refresh]
  )

  return {
    projects,
    pagination,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProjectRecord,
  }
}