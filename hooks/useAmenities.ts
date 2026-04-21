import { useState, useCallback } from "react"

export interface AmenityData {
  _id?: string
  locationId: string
  name: string
  nameArabic: string
  category: "amenity" | "facility"
  description?: string
  quantity?: number
  status: "active" | "inactive"
  createdAt?: Date
  updatedAt?: Date
}

interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
  hasNext: boolean
  hasPrev: boolean
}

interface UseAmenitiesReturn {
  amenities: AmenityData[]
  pagination: Pagination
  loading: boolean
  error: string | null
  fetchAmenities: (filters?: any, page?: number, limit?: number) => Promise<void>
  createAmenity: (data: AmenityData) => Promise<void>
  updateAmenity: (id: string, data: Partial<AmenityData>) => Promise<void>
  deleteAmenity: (id: string) => Promise<void>
}

export function useAmenities(): UseAmenitiesReturn {
  const [amenities, setAmenities] = useState<AmenityData[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 50,
    total: 0,
    pages: 0,
    hasNext: false,
    hasPrev: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchAmenities = useCallback(
    async (filters?: any, page = 1, limit = 50) => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams()
        params.append("page", String(page))
        params.append("limit", String(limit))

        if (filters?.locationId) {
          params.append("locationId", filters.locationId)
        }
        if (filters?.category) {
          params.append("category", filters.category)
        }
        if (filters?.status) {
          params.append("status", filters.status)
        }
        if (filters?.search) {
          params.append("search", filters.search)
        }

        const response = await fetch(`/api/amenities?${params.toString()}`)

        if (!response.ok) {
          throw new Error(`Failed to fetch amenities: ${response.statusText}`)
        }

        const result = await response.json()
        setAmenities(result.data || [])
        setPagination(result.pagination)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to fetch amenities"
        setError(message)
        console.error("[useAmenities] fetchAmenities error:", err)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const createAmenity = useCallback(
    async (data: AmenityData) => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch("/api/amenities", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to create amenity")
        }

        await fetchAmenities({ locationId: data.locationId }, 1, 50)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create amenity"
        setError(message)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [fetchAmenities]
  )

  const updateAmenity = useCallback(
    async (id: string, data: Partial<AmenityData>) => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/amenities/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to update amenity")
        }

        const updated = await response.json()
        setAmenities((prev) =>
          prev.map((amenity) => (amenity._id === id ? updated : amenity))
        )
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update amenity"
        setError(message)
        throw err
      } finally {
        setLoading(false)
      }
    },
    []
  )

  const deleteAmenity = useCallback(
    async (id: string) => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/amenities/${id}`, {
          method: "DELETE",
        })

        if (!response.ok) {
          const errorData = await response.json()
          throw new Error(errorData.error || "Failed to delete amenity")
        }

        setAmenities((prev) => prev.filter((amenity) => amenity._id !== id))
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to delete amenity"
        setError(message)
        throw err
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return {
    amenities,
    pagination,
    loading,
    error,
    fetchAmenities,
    createAmenity,
    updateAmenity,
    deleteAmenity,
  }
}