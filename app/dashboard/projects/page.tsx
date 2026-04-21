"use client"

import { useState, useEffect, useRef } from "react"
import { Sidebar } from "@/components/sidebar"
import { AddProjectModal } from "@/components/add-project-modal"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Plus, Search, AlertCircle, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useProjects, ProjectFormData } from "@/hooks/useProjects"

// ─── Debounce ──────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ─── Plain cell ─────────────────────────────────────────────────
function Cell({ value, className = "" }: { value?: string | number; className?: string }) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground text-xs">—</span>
  }
  return (
    <span className={`text-sm text-foreground ${className}`} title={String(value)}>
      {value}
    </span>
  )
}

// ─── Badge list ─────────────────────────────────────────────────
type BadgeVariant = "blue" | "violet" | "teal" | "orange"

const BADGE_STYLES: Record<BadgeVariant, string> = {
  blue:   "bg-blue-50   text-blue-700   border-blue-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  teal:   "bg-teal-50   text-teal-700   border-teal-200",
  orange: "bg-orange-50 text-orange-700 border-orange-200",
}

function BadgeList({
  items,
  variant = "blue",
  maxVisible = 3,
}: {
  items?: string[]
  variant?: BadgeVariant
  maxVisible?: number
}) {
  if (!items || items.length === 0) {
    return <span className="text-muted-foreground text-xs">—</span>
  }

  const visible   = items.slice(0, maxVisible)
  const remaining = items.length - maxVisible

  return (
    <div className="flex flex-wrap gap-1 max-w-[220px]">
      {visible.map((item) => (
        <span
          key={item}
          title={item}
          className={`inline-block max-w-[100px] truncate px-1.5 py-0.5 rounded border text-[11px] font-medium leading-tight ${BADGE_STYLES[variant]}`}
        >
          {item}
        </span>
      ))}
      {remaining > 0 && (
        <span
          className="inline-block px-1.5 py-0.5 rounded border text-[11px] font-medium leading-tight bg-muted text-muted-foreground border-border"
          title={items.slice(maxVisible).join(", ")}
        >
          +{remaining}
        </span>
      )}
    </div>
  )
}

// ─── Modal state ───────────────────────────────────────────────
type ModalState =
  | { mode: "closed" }
  | { mode: "add" }
  | { mode: "edit"; projectId: string; initialData: ProjectFormData }

export default function Home() {
  const [currentPage, setCurrentPage] = useState("project-list")
  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage] = useState(1)
  const [limit] = useState(50)

  const [modalState, setModalState] = useState<ModalState>({ mode: "closed" })

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean
    projectId: string
    projectName: string
  }>({ isOpen: false, projectId: "", projectName: "" })

  const [isDeleting,   setIsDeleting]   = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError,  setSubmitError]  = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchQuery, 400)

  const { projects, pagination, loading, error, fetchProjects, createProject, updateProject, deleteProjectRecord } =
    useProjects()

  const fetchRef = useRef(fetchProjects)
  useEffect(() => { fetchRef.current = fetchProjects }, [fetchProjects])

  useEffect(() => {
    const filters: Record<string, string> = {}
    if (debouncedSearch) filters.search = debouncedSearch
    fetchRef.current(filters, page, limit)
  }, [debouncedSearch, page, limit])

  // ── Modal open helpers ───────────────────────────────────────
  const openAddModal = () => {
    setSubmitError(null)
    setModalState({ mode: "add" })
  }

  const openEditModal = (project: any) => {
    setSubmitError(null)
    const initialData: ProjectFormData = {
      masterLocationId:         project.masterLocationId         ?? "",   // ← NEW
      masterLocation:           project.masterLocation           ?? "",
      projectName:              project.projectName              ?? "",
      basement:                 project.basement                 ?? "",
      ground:                   project.ground                   ?? "",
      podium:                   project.podium                   ?? "",
      floors:                   project.floors                   ?? "",
      plotPermission1:          project.plotPermission1          ?? "",
      plotPermission2:          project.plotPermission2          ?? "",
      plotPermission3:          project.plotPermission3          ?? "",
      plotPermission4:          project.plotPermission4          ?? "",
      plotPermission5:          project.plotPermission5          ?? "",
      plotNumber:               project.plotNumber               ?? "",
      far:                      project.far                      ?? "",
      plotSizeSqFt:             project.plotSizeSqFt             ?? "",
      plotBuaSqFt:              project.plotBuaSqFt              ?? "",
      launchDate:               project.launchDate               ?? "",
      completionDate:           project.completionDate           ?? "",
      projectLegalStatus:       project.projectLegalStatus       ?? "",
      projectCompletionStatus:  project.projectCompletionStatus  ?? "",
      salesStatus:              project.salesStatus              ?? "",
      downPayment:              project.downPayment              ?? "",
      duringConstruction:       project.duringConstruction       ?? "",
      uponCompletion:           project.uponCompletion           ?? "",
      postHandover:             project.postHandover             ?? "",
      // ── Facilities / Amenities ──────────────────────────────
      facilities:               Array.isArray(project.facilities)       ? project.facilities       : [],
      facilityNames:            Array.isArray(project.facilityNames)    ? project.facilityNames    : [],
      subFacilities:            Array.isArray(project.subFacilities)    ? project.subFacilities    : [],
      subFacilityNames:         Array.isArray(project.subFacilityNames) ? project.subFacilityNames : [],
      amenities:                Array.isArray(project.amenities)        ? project.amenities        : [],
      amenityNames:             Array.isArray(project.amenityNames)     ? project.amenityNames     : [],
      subAmenities:             Array.isArray(project.subAmenities)     ? project.subAmenities     : [],
      subAmenityNames:          Array.isArray(project.subAmenityNames)  ? project.subAmenityNames  : [],
      // ── Costs ───────────────────────────────────────────────
      costPlotAed:              project.costPlotAed              ?? "",
      costConstructionAed:      project.costConstructionAed      ?? "",
      costSellingAed:           project.costSellingAed           ?? "",
      costOtherAed:             project.costOtherAed             ?? "",
      costTotalAed:             project.costTotalAed             ?? "",
      costTotalPerSqFt:         project.costTotalPerSqFt         ?? "",
      developerName:            project.developerName            ?? "",
    }
    setModalState({ mode: "edit", projectId: project._id, initialData })
  }

  const closeModal = () => {
    if (!isSubmitting) {
      setModalState({ mode: "closed" })
      setSubmitError(null)
    }
  }

  // ── Submit handlers ──────────────────────────────────────────
  const handleSubmit = async (data: ProjectFormData) => {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      if (modalState.mode === "edit") {
        await updateProject(modalState.projectId, data)
      } else {
        await createProject(data)
      }
      setModalState({ mode: "closed" })
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save project"
      setSubmitError(msg)
      throw err
    } finally {
      setIsSubmitting(false)
    }
  }

  // ── Delete handlers ──────────────────────────────────────────
  const handleDeleteClick = (id: string, name: string) => {
    setDeleteModal({ isOpen: true, projectId: id, projectName: name })
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteProjectRecord(deleteModal.projectId)
      setDeleteModal({ isOpen: false, projectId: "", projectName: "" })
    } catch (err) {
      console.error(err)
    } finally {
      setIsDeleting(false)
    }
  }

  const isModalOpen = modalState.mode !== "closed"

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8">

          {/* Page Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Project List</h1>
                <p className="text-muted-foreground mt-1">Manage your development projects</p>
              </div>
              <Button
                onClick={openAddModal}
                disabled={loading}
                className="flex items-center gap-2 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Add Project
              </Button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900">Error loading projects</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Search & Stats */}
          <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects... (min 3 chars)"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPage(1)
                }}
                className="pl-10 bg-white"
              />
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {loading ? (
                <>
                  <Spinner className="h-4 w-4" />
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">{pagination.total}</span>{" "}
                  {pagination.total === 1 ? "project" : "projects"} found
                </>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[2400px]">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Master Location</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Project Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Basement</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Ground</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Podium</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Floors</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Perm 1</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Perm 2</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Perm 3</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Perm 4</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Perm 5</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Plot Number</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">FAR</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Plot Size (Sq.Ft)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">BUA (Sq.Ft)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Launch Date</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Completion Date</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Legal Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Completion Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Sales Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Down Payment</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">During Construction</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Upon Completion</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Post Handover</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Facilities</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Sub Facilities</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Amenities</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Sub Amenities</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Plot (AED)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Construction (AED)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Selling (AED)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Other (AED)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Total (AED)</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Cost Per Sq.Ft</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Developer Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={36} className="px-4 py-8 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <Spinner className="h-4 w-4" />
                          <span className="text-muted-foreground">Loading projects...</span>
                        </div>
                      </td>
                    </tr>
                  ) : projects.length === 0 ? (
                    <tr>
                      <td colSpan={36}>
                        <div className="flex flex-col items-center justify-center py-16 px-4">
                          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                            <Plus className="h-6 w-6 text-muted-foreground" />
                          </div>
                          <p className="text-muted-foreground text-center">
                            No projects found. Click &quot;Add Project&quot; to create one.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    projects.map((p) => (
                      <tr key={p._id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.masterLocation} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap font-medium"><Cell value={p.projectName} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.basement} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.ground} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.podium} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.floors} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.plotPermission1} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.plotPermission2} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.plotPermission3} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.plotPermission4} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.plotPermission5} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.plotNumber} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.far} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.plotSizeSqFt} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.plotBuaSqFt} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.launchDate} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.completionDate} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.projectLegalStatus} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.projectCompletionStatus} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.salesStatus} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.downPayment} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.duringConstruction} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.uponCompletion} /></td>
                        <td className="px-4 py-3.5 text-center whitespace-nowrap"><Cell value={p.postHandover} /></td>
                        <td className="px-4 py-3.5"><BadgeList items={p.facilityNames}    variant="blue"   /></td>
                        <td className="px-4 py-3.5"><BadgeList items={p.subFacilityNames} variant="violet" /></td>
                        <td className="px-4 py-3.5"><BadgeList items={p.amenityNames}     variant="teal"   /></td>
                        <td className="px-4 py-3.5"><BadgeList items={p.subAmenityNames}  variant="orange" /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.costPlotAed} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.costConstructionAed} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.costSellingAed} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.costOtherAed} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.costTotalAed} /></td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap"><Cell value={p.costTotalPerSqFt} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={p.developerName} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(p)}
                              className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 gap-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteClick(p._id, p.projectName)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700 gap-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(pagination.pages, page + 1))}
                  disabled={page === pagination.pages}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Unified Add / Edit Modal ─────────────────────────── */}
      <AddProjectModal
        key={
          modalState.mode === "edit"
            ? `edit-${modalState.projectId}`
            : "add"
        }
        isOpen={isModalOpen}
        onClose={closeModal}
        onSubmit={handleSubmit}
        isLoading={isSubmitting}
        error={submitError}
        mode={modalState.mode === "edit" ? "edit" : "add"}
        initialData={modalState.mode === "edit" ? modalState.initialData : null}
      />

      {/* ── Delete Confirmation Modal ────────────────────────── */}
      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Project?"
        description={`Are you sure you want to delete the project "${deleteModal.projectName}"? This action cannot be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() =>
          setDeleteModal({ isOpen: false, projectId: "", projectName: "" })
        }
      />
    </div>
  )
}