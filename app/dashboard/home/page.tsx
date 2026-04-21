"use client"

import { useState, useEffect, useRef } from "react"
import { Sidebar } from "@/components/sidebar"
import { AddLocationModal } from "@/components/add-location-modal"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Plus, Search, Building2, MapPin, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useLocations, LocationFormData } from "@/hooks/useLocations"

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debouncedValue
}

// Badges always show names. Items come back from the API as { _id, name } objects
// (populated via $lookup), so we use item.name directly. The map is a fallback
// for bare-string IDs from older records.
function BadgeList({ ids, map = {} }: { ids?: any[]; map?: Record<string, string> }) {
  if (!ids || ids.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>
  }
  return (
    <div className="flex flex-wrap gap-1 max-w-[200px]">
      {ids.map((id, i) => {
        const strId = typeof id === "object" ? String(id._id) : id
        const name  = typeof id === "object" ? (id.name ?? "—") : (map[id] ?? id)
        return (
          <span
            key={strId ?? i}
            className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-primary/10 text-primary whitespace-nowrap"
          >
            {name}
          </span>
        )
      })}
    </div>
  )
}

export default function Home() {
  const [currentPage, setCurrentPage] = useState("master-location")

  const [isModalOpen, setIsModalOpen]         = useState(false)
  const [editingLocation, setEditingLocation] = useState<any | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage]               = useState(1)
  const [limit]                       = useState(50)

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean; locationId: string; locationName: string
  }>({ isOpen: false, locationId: "", locationName: "" })
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [updateError, setUpdateError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchQuery, 400)

  const {
    locations,
    pagination,
    loading,
    error,
    fetchLocations,
    createLocation,
    deleteLocationRecord,
  } = useLocations()

  const fetchLocationsRef = useRef(fetchLocations)
  useEffect(() => { fetchLocationsRef.current = fetchLocations }, [fetchLocations])

  // ─── Fetch locations ──────────────────────────────────────────
  useEffect(() => {
    const filters: any = {}
    if (debouncedSearch) filters.search = debouncedSearch
    fetchLocationsRef.current(filters, page, limit)
  }, [debouncedSearch, page, limit])

  // ─── Modal handlers ───────────────────────────────────────────
  const handleOpenAddModal = () => {
    setEditingLocation(null)
    setUpdateError(null)
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (location: any) => {
    setEditingLocation(location)
    setUpdateError(null)
    setIsModalOpen(true)
  }

  const handleModalClose = () => {
    setIsModalOpen(false)
    setTimeout(() => {
      setEditingLocation(null)
      setUpdateError(null)
    }, 300)
  }

  const handleAddLocation = async (data: LocationFormData) => {
  await createLocation(data)
  const filters: any = {}
  if (debouncedSearch) filters.search = debouncedSearch
  await fetchLocationsRef.current(filters, page, limit)
}

  const handleUpdateLocation = async (id: string, data: LocationFormData) => {
    setIsUpdating(true)
    setUpdateError(null)
    try {
      const res = await fetch(`/api/locations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || "Failed to update location")
      }
      const filters: any = {}
      if (debouncedSearch) filters.search = debouncedSearch
      await fetchLocationsRef.current(filters, page, limit)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeleteClick = (id: string, name: string) => {
    setDeleteModal({ isOpen: true, locationId: id, locationName: name })
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteLocationRecord(deleteModal.locationId)
      setDeleteModal({ isOpen: false, locationId: "", locationName: "" })
    } catch (err) {
      console.error("Failed to delete:", err)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDeleteCancel = () => {
    setDeleteModal({ isOpen: false, locationId: "", locationName: "" })
  }

  const formatNumber = (value: string | number) => {
    const num = typeof value === "string" ? parseFloat(value) : value
    if (isNaN(num)) return value
    return num.toLocaleString()
  }

  // Total columns = 21
  const TOTAL_COLS = 21

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8">
          {currentPage === "master-location" ? (
            <>
              {/* Page Header */}
              <div className="mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Add Master Location</h1>
                    <p className="text-muted-foreground mt-1">Manage and add development locations</p>
                  </div>
                  <Button
                    onClick={handleOpenAddModal}
                    disabled={loading}
                    className="flex items-center gap-2 shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Add Location
                  </Button>
                </div>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-red-900">Error loading locations</p>
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              )}

              {/* Search & Stats */}
              <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search locations... ( Min 4 characters )"
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                    className="pl-10 bg-white"
                  />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {loading ? (
                    <><Spinner className="h-4 w-4" /><span>Loading...</span></>
                  ) : (
                    <><span className="font-medium text-foreground">{pagination.total}</span>&nbsp;{pagination.total === 1 ? "location" : "locations"} found</>
                  )}
                </div>
              </div>

              {/* Table */}
              <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
                <div className="overflow-x-auto" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
                  <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>
                  <div className="hide-scrollbar overflow-x-auto">
                    <table className="w-full min-w-[2600px]">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Country</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">City</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Road Location</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Development (EN)</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Development (AR)</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Quality</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Sub Dev</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Facilities</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Sub Facilities</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Amenities</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Sub Amenities</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">BUA (Sqft)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Facility (Sqft)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Amenities (Sqft)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Total Land (Sqft)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Land (AED)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Infra (AED)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Other (AED)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Total (AED)</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost/Sqft (AED)</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {loading ? (
                          <tr>
                            <td colSpan={TOTAL_COLS} className="px-4 py-8 text-center">
                              <div className="flex justify-center items-center gap-2">
                                <Spinner className="h-4 w-4" />
                                <span className="text-muted-foreground">Loading locations...</span>
                              </div>
                            </td>
                          </tr>
                        ) : locations.length === 0 ? (
                          <tr>
                            <td colSpan={TOTAL_COLS}>
                              <div className="flex flex-col items-center justify-center py-16 px-4">
                                <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                                  <MapPin className="h-6 w-6 text-muted-foreground" />
                                </div>
                                <p className="text-muted-foreground text-center">
                                  No locations found. Click &quot;Add Location&quot; to create one.
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          locations.map((location) => (
                            <tr key={location._id} className="hover:bg-muted/30 transition-colors">
                              <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap">{location.country}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap">{location.city}</td>
                              <td className="px-4 py-3.5 text-sm text-muted-foreground whitespace-nowrap">{location.roadLocation}</td>
                              <td className="px-4 py-3.5 text-sm font-medium text-foreground whitespace-nowrap">{location.developmentEnglishName}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap" dir="rtl">{location.developmentArabicName}</td>
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                  {location.locationQuality}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-sm text-muted-foreground whitespace-nowrap">
                                {location.subDevelopment || <span className="text-muted-foreground">—</span>}
                              </td>

                              {/* Facilities */}
                              <td className="px-4 py-3.5">
                                <BadgeList ids={location.facilities} />
                              </td>

                              {/* Sub Facilities */}
                              <td className="px-4 py-3.5">
                                <BadgeList ids={(location as any).subFacilities} />
                              </td>

                              {/* Amenities */}
                              <td className="px-4 py-3.5">
                                <BadgeList ids={location.amenities} />
                              </td>

                              {/* Sub Amenities */}
                              <td className="px-4 py-3.5">
                                <BadgeList ids={(location as any).subAmenities} />
                              </td>

                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.buaAreaSqft)}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.facilityAreaSqft)}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.amenitiesAreaSqft)}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.totalLandSizeSqft)}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.costLandAed)}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.costInfrastructureAed)}</td>
                              <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.costOtherAed)}</td>
                              <td className="px-4 py-3.5 text-sm font-medium text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.costTotalAed)}</td>
                              <td className="px-4 py-3.5 text-sm font-medium text-foreground text-right whitespace-nowrap font-mono">{formatNumber(location.costTotalPerSqftAed)}</td>

                              {/* Actions */}
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleOpenEditModal(location)}
                                    className="text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteClick(location._id, location.developmentEnglishName)}
                                    className="text-red-600 hover:bg-red-50"
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Pagination */}
              {!loading && pagination.pages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.pages} ({pagination.total} total)
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(Math.max(1, page - 1))}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(Math.min(pagination.pages, page + 1))}
                      disabled={page === pagination.pages}
                    >
                      Next<ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center mb-6">
                <Building2 className="h-10 w-10 text-muted-foreground" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 text-center">
                Add Facilities &amp; Amenities
              </h1>
              <p className="text-muted-foreground text-center max-w-md">
                This section is coming soon. You&apos;ll be able to manage facilities and amenities here.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Add / Edit Location Modal */}
      <AddLocationModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSubmit={handleAddLocation}
        onUpdate={handleUpdateLocation}
        isLoading={loading || isUpdating}
        error={error || updateError}
        editingLocation={editingLocation}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Location"
        description="Are you sure you want to delete this location? All associated data will be permanently removed."
        itemName={deleteModal.locationName}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </div>
  )
}