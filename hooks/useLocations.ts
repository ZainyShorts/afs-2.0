import { useState, useCallback, useEffect } from 'react'

export interface LocationFormData {
  country: string
  city: string
  roadLocation: string
  developmentEnglishName: string
  developmentArabicName: string
  locationQuality: string
  subDevelopment: string
  buaAreaSqft: string
  facilityAreaSqft: string
  amenitiesAreaSqft: string
  totalLandSizeSqft: string
  costLandAed: string
  costInfrastructureAed: string
  costOtherAed: string
  costTotalAed: string
  costTotalPerSqftAed: string 
   subFacilities?: string[]   // ← add
  subAmenities?: string[] 
}

export interface LocationRecord extends LocationFormData {
  _id: string
  createdAt: string
  updatedAt: string
}

export interface LocationsResponse {
  locations: LocationRecord[]
  pagination: {
    total: number
    page: number
    limit: number
    pages: number
  }
}

export interface LocationFilters {
  country?: string
  city?: string
  quality?: string
  subDev?: string
  name?: string
  search?: string
  status?: string
  costMin?: number
  costMax?: number
  sizeMin?: number
  sizeMax?: number
}

export function useLocations() {
  const [locations, setLocations] = useState<LocationRecord[]>([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, pages: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch locations with filters
  const fetchLocations = useCallback(
    async (
      filters: LocationFilters = {},
      page: number = 1,
      limit: number = 50,
      sortBy: string = 'createdAt',
      sortOrder: 'asc' | 'desc' = 'desc'
    ) => {
      setLoading(true)
      setError(null)

      try {
        const params = new URLSearchParams()

        // Add filters
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            params.append(key, String(value))
          }
        })

        // Add pagination
        params.append('page', String(page))
        params.append('limit', String(limit))
        params.append('sortBy', sortBy)
        params.append('sortOrder', sortOrder)

        const response = await fetch(`/api/locations?${params.toString()}`)

        if (!response.ok) {
          throw new Error(`Failed to fetch locations: ${response.status}`)
        }

        const data: LocationsResponse = await response.json()
        setLocations(data.locations)
        setPagination(data.pagination)
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An error occurred'
        setError(errorMessage)
        console.error('Error fetching locations:', err)
      } finally {
        setLoading(false)
      }
    },
    []
  )

  // Create location
  const createLocation = useCallback(async (data: LocationFormData) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to create location: ${response.status}`)
      }

      const newLocation: LocationRecord = await response.json()
      setLocations((prev) => [newLocation, ...prev])
      setPagination((prev) => ({ ...prev, total: prev.total + 1 }))
      return newLocation
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('Error creating location:', err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Update location
  const updateLocationRecord = useCallback(async (id: string, data: Partial<LocationFormData>) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/locations/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to update location: ${response.status}`)
      }

      const updatedLocation: LocationRecord = await response.json()
      setLocations((prev) =>
        prev.map((loc) => (loc._id === id ? updatedLocation : loc))
      )
      return updatedLocation
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('Error updating location:', err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Delete location
  const deleteLocationRecord = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/locations/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `Failed to delete location: ${response.status}`)
      }

      setLocations((prev) => prev.filter((loc) => loc._id !== id))
      setPagination((prev) => ({ ...prev, total: prev.total - 1 }))
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('Error deleting location:', err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  // Get a single location
  const getLocation = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/locations/${id}`)

      if (!response.ok) {
        throw new Error(`Failed to fetch location: ${response.status}`)
      }

      const location: LocationRecord = await response.json()
      return location
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('Error fetching location:', err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    locations,
    pagination,
    loading,
    error,
    fetchLocations,
    createLocation,
    updateLocationRecord,
    deleteLocationRecord,
    getLocation,
  }
}
