"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Plus, Trash2, Building2, Waves, Search, Loader2,
  Pencil, X, Check, LayoutList, FolderOpen, Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sidebar } from "@/components/sidebar"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce } from "@/hooks/useDebounce"
import { toast } from "sonner"

// ─── Types ────────────────────────────────────────────────────────
interface Item {
  _id: string
  name: string
  createdAt: string
  updatedAt: string
}

type EntityType =
  | "facility" | "amenity" | "sub-facility" | "sub-amenity"
  | "project-facility" | "project-amenity" | "project-sub-facility" | "project-sub-amenity"

interface DeleteModalState { isOpen: boolean; id: string; name: string; type: EntityType }
interface EditState { id: string; value: string }

const EMPTY_DELETE: DeleteModalState = { isOpen: false, id: "", name: "", type: "facility" }

const ENTITY_ENDPOINT: Record<EntityType, string> = {
  "facility": "facilities", "amenity": "amenities",
  "sub-facility": "sub-facilities", "sub-amenity": "sub-amenities",
  "project-facility": "project-facilities", "project-amenity": "project-amenities",
  "project-sub-facility": "project-sub-facilities", "project-sub-amenity": "project-sub-amenities",
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? "Something went wrong.")
  return (json.data ?? json) as T
}

function labelFor(type: EntityType): string {
  return ({
    "facility": "Development Facility", "amenity": "Development Amenity",
    "sub-facility": "Development Sub Facility", "sub-amenity": "Development Sub Amenity",
    "project-facility": "Project Facility", "project-amenity": "Project Amenity",
    "project-sub-facility": "Project Sub Facility", "project-sub-amenity": "Project Sub Amenity",
  })[type]
}

// ─── Tab button ────────────────────────────────────────────────────
function TabButton({
  active, onClick, children, count,
}: { active: boolean; onClick: () => void; children: React.ReactNode; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`relative flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl transition-all duration-200 ${
        active
          ? "bg-white text-foreground shadow-sm border border-border"
          : "text-muted-foreground hover:text-foreground hover:bg-white/50"
      }`}
    >
      {children}
      <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full tabular-nums ${
        active ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
      }`}>
        {count}
      </span>
    </button>
  )
}

// ─── Card component ───────────────────────────────────────────────
interface CardProps {
  title: string
  shortTitle: string
  icon: React.ReactNode
  gradient: string
  count: number
  items: Item[]
  isLoading: boolean
  addInput: string
  searchInput: string
  isAdding: boolean
  editState: EditState | null
  isSavingEdit: boolean
  onAddInputChange: (v: string) => void
  onSearchChange: (v: string) => void
  onAdd: () => void
  onDeleteClick: (item: Item) => void
  onEditStart: (item: Item) => void
  onEditChange: (v: string) => void
  onEditSave: () => void
  onEditCancel: () => void
  placeholder: string
}

function FacilityCard({
  title, shortTitle, icon, gradient, count, items, isLoading,
  addInput, searchInput, isAdding, editState, isSavingEdit,
  onAddInputChange, onSearchChange, onAdd, onDeleteClick,
  onEditStart, onEditChange, onEditSave, onEditCancel, placeholder,
}: CardProps) {
  const safeItems = Array.isArray(items) ? items : []

  return (
    <div className="flex flex-col rounded-2xl border border-border bg-white shadow-sm overflow-hidden h-full">

      {/* Gradient header */}
      <div className={`${gradient} px-4 pt-4 pb-5 relative overflow-hidden flex-shrink-0`}>
        <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/10" />
        <div className="absolute right-4 top-8 h-10 w-10 rounded-full bg-white/10" />

        <div className="relative flex items-start justify-between">
          <div className="h-9 w-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white shadow-sm">
            {icon}
          </div>
          <div className="bg-white/20 rounded-full px-2.5 py-0.5">
            <span className="text-xs font-bold tabular-nums text-white">{count}</span>
          </div>
        </div>

        <div className="relative mt-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-white/60 leading-none mb-1">
            {shortTitle}
          </p>
          <h3 className="text-sm font-bold text-white leading-snug">{title}</h3>
        </div>
      </div>

      {/* Add + Search */}
      <div className="px-3 pt-3 pb-2.5 border-b border-border space-y-2 flex-shrink-0 bg-muted/10">
        <div className="flex gap-1.5">
          <Input
            placeholder={placeholder}
            value={addInput}
            onChange={(e) => onAddInputChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onAdd()}
            className="text-xs h-8 bg-white shadow-none border-border/70"
            disabled={isAdding}
          />
          <Button
            onClick={onAdd}
            size="sm"
            disabled={isAdding || !addInput.trim()}
            className="h-8 px-2.5 flex-shrink-0"
          >
            {isAdding ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground/50 pointer-events-none" />
          <Input
            placeholder="Search…"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            className="text-xs h-7 bg-white pl-7 shadow-none border-border/50"
          />
          {searchInput && (
            <button onClick={() => onSearchChange("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground">
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <ul className="flex-1 divide-y divide-border/50 overflow-y-auto" style={{ maxHeight: 224 }}>
        {isLoading ? (
          <li className="flex items-center justify-center py-8">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground/30" />
          </li>
        ) : safeItems.length === 0 ? (
          <li className="flex flex-col items-center justify-center py-8 px-3 text-center">
            <p className="text-xs text-muted-foreground/50">
              {searchInput ? "No results." : "Nothing added yet"}
            </p>
          </li>
        ) : (
          safeItems.map((item) => (
            <li key={item._id} className="flex items-center gap-2 px-3 py-2 hover:bg-muted/30 transition-colors group">
              {editState?.id === item._id ? (
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <Input
                    value={editState.value}
                    onChange={(e) => onEditChange(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") onEditSave(); if (e.key === "Escape") onEditCancel() }}
                    autoFocus
                    className="h-6 text-xs py-0 shadow-none"
                    disabled={isSavingEdit}
                  />
                  <button onClick={onEditSave} disabled={isSavingEdit || !editState.value.trim()}
                    className="p-1 rounded hover:bg-green-50 text-green-600 disabled:opacity-40 flex-shrink-0">
                    {isSavingEdit ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                  </button>
                  <button onClick={onEditCancel} className="p-1 rounded hover:bg-muted text-muted-foreground flex-shrink-0">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-xs text-foreground truncate flex-1">{item.name}</span>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button onClick={() => onEditStart(item)}
                      className="p-1 rounded hover:bg-muted text-muted-foreground/50 hover:text-foreground transition-colors">
                      <Pencil className="h-2.5 w-2.5" />
                    </button>
                    <button onClick={() => onDeleteClick(item)}
                      className="p-1 rounded hover:bg-red-50 text-muted-foreground/50 hover:text-red-500 transition-colors">
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────
export default function FacilitiesAndAmenitiesPage() {
  const [activeTab, setActiveTab] = useState<"development" | "project">("development")

  const [facilityInput, setFacilityInput] = useState("")
  const [amenityInput, setAmenityInput] = useState("")
  const [subFacilityInput, setSubFacilityInput] = useState("")
  const [subAmenityInput, setSubAmenityInput] = useState("")
  const [projectFacilityInput, setProjectFacilityInput] = useState("")
  const [projectAmenityInput, setProjectAmenityInput] = useState("")
  const [projectSubFacilityInput, setProjectSubFacilityInput] = useState("")
  const [projectSubAmenityInput, setProjectSubAmenityInput] = useState("")

  const [facilitySearch, setFacilitySearch] = useState("")
  const [amenitySearch, setAmenitySearch] = useState("")
  const [subFacilitySearch, setSubFacilitySearch] = useState("")
  const [subAmenitySearch, setSubAmenitySearch] = useState("")
  const [projectFacilitySearch, setProjectFacilitySearch] = useState("")
  const [projectAmenitySearch, setProjectAmenitySearch] = useState("")
  const [projectSubFacilitySearch, setProjectSubFacilitySearch] = useState("")
  const [projectSubAmenitySearch, setProjectSubAmenitySearch] = useState("")

  const dFacility     = useDebounce(facilitySearch, 350)
  const dAmenity      = useDebounce(amenitySearch, 350)
  const dSubFacility  = useDebounce(subFacilitySearch, 350)
  const dSubAmenity   = useDebounce(subAmenitySearch, 350)
  const dPFacility    = useDebounce(projectFacilitySearch, 350)
  const dPAmenity     = useDebounce(projectAmenitySearch, 350)
  const dPSubFacility = useDebounce(projectSubFacilitySearch, 350)
  const dPSubAmenity  = useDebounce(projectSubAmenitySearch, 350)

  const [facilities,           setFacilities]           = useState<Item[]>([])
  const [amenities,            setAmenities]            = useState<Item[]>([])
  const [subFacilities,        setSubFacilities]        = useState<Item[]>([])
  const [subAmenities,         setSubAmenities]         = useState<Item[]>([])
  const [projectFacilities,    setProjectFacilities]    = useState<Item[]>([])
  const [projectAmenities,     setProjectAmenities]     = useState<Item[]>([])
  const [projectSubFacilities, setProjectSubFacilities] = useState<Item[]>([])
  const [projectSubAmenities,  setProjectSubAmenities]  = useState<Item[]>([])

  const [facilitiesLoading,           setFacilitiesLoading]           = useState(true)
  const [amenitiesLoading,            setAmenitiesLoading]            = useState(true)
  const [subFacilitiesLoading,        setSubFacilitiesLoading]        = useState(true)
  const [subAmenitiesLoading,         setSubAmenitiesLoading]         = useState(true)
  const [projectFacilitiesLoading,    setProjectFacilitiesLoading]    = useState(true)
  const [projectAmenitiesLoading,     setProjectAmenitiesLoading]     = useState(true)
  const [projectSubFacilitiesLoading, setProjectSubFacilitiesLoading] = useState(true)
  const [projectSubAmenitiesLoading,  setProjectSubAmenitiesLoading]  = useState(true)

  const [isAddingFacility,           setIsAddingFacility]           = useState(false)
  const [isAddingAmenity,            setIsAddingAmenity]            = useState(false)
  const [isAddingSubFacility,        setIsAddingSubFacility]        = useState(false)
  const [isAddingSubAmenity,         setIsAddingSubAmenity]         = useState(false)
  const [isAddingProjectFacility,    setIsAddingProjectFacility]    = useState(false)
  const [isAddingProjectAmenity,     setIsAddingProjectAmenity]     = useState(false)
  const [isAddingProjectSubFacility, setIsAddingProjectSubFacility] = useState(false)
  const [isAddingProjectSubAmenity,  setIsAddingProjectSubAmenity]  = useState(false)

  const [isDeleting, setIsDeleting] = useState(false)

  const [facilityEdit,           setFacilityEdit]           = useState<EditState | null>(null)
  const [amenityEdit,            setAmenityEdit]            = useState<EditState | null>(null)
  const [subFacilityEdit,        setSubFacilityEdit]        = useState<EditState | null>(null)
  const [subAmenityEdit,         setSubAmenityEdit]         = useState<EditState | null>(null)
  const [projectFacilityEdit,    setProjectFacilityEdit]    = useState<EditState | null>(null)
  const [projectAmenityEdit,     setProjectAmenityEdit]     = useState<EditState | null>(null)
  const [projectSubFacilityEdit, setProjectSubFacilityEdit] = useState<EditState | null>(null)
  const [projectSubAmenityEdit,  setProjectSubAmenityEdit]  = useState<EditState | null>(null)

  const [isSavingFacility,           setIsSavingFacility]           = useState(false)
  const [isSavingAmenity,            setIsSavingAmenity]            = useState(false)
  const [isSavingSubFacility,        setIsSavingSubFacility]        = useState(false)
  const [isSavingSubAmenity,         setIsSavingSubAmenity]         = useState(false)
  const [isSavingProjectFacility,    setIsSavingProjectFacility]    = useState(false)
  const [isSavingProjectAmenity,     setIsSavingProjectAmenity]     = useState(false)
  const [isSavingProjectSubFacility, setIsSavingProjectSubFacility] = useState(false)
  const [isSavingProjectSubAmenity,  setIsSavingProjectSubAmenity]  = useState(false)

  const [deleteModal, setDeleteModal] = useState<DeleteModalState>(EMPTY_DELETE)

  function makeFetcher(
    endpoint: string,
    setter: React.Dispatch<React.SetStateAction<Item[]>>,
    setLoading: React.Dispatch<React.SetStateAction<boolean>>
  ) {
    return useCallback(async (search?: string) => {
      setLoading(true)
      try {
        const params = search ? `?search=${encodeURIComponent(search)}` : ""
        const data = await apiFetch<Item[]>(`/api/${endpoint}${params}`)
        setter(Array.isArray(data) ? data : [])
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : `Failed to load ${endpoint}.`)
        setter([])
      } finally {
        setLoading(false)
      }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps
  }

  const fetchFacilities           = makeFetcher("facilities",             setFacilities,           setFacilitiesLoading)
  const fetchAmenities            = makeFetcher("amenities",              setAmenities,            setAmenitiesLoading)
  const fetchSubFacilities        = makeFetcher("sub-facilities",         setSubFacilities,        setSubFacilitiesLoading)
  const fetchSubAmenities         = makeFetcher("sub-amenities",          setSubAmenities,         setSubAmenitiesLoading)
  const fetchProjectFacilities    = makeFetcher("project-facilities",     setProjectFacilities,    setProjectFacilitiesLoading)
  const fetchProjectAmenities     = makeFetcher("project-amenities",      setProjectAmenities,     setProjectAmenitiesLoading)
  const fetchProjectSubFacilities = makeFetcher("project-sub-facilities", setProjectSubFacilities, setProjectSubFacilitiesLoading)
  const fetchProjectSubAmenities  = makeFetcher("project-sub-amenities",  setProjectSubAmenities,  setProjectSubAmenitiesLoading)

  useEffect(() => { fetchFacilities()           }, [fetchFacilities])
  useEffect(() => { fetchAmenities()            }, [fetchAmenities])
  useEffect(() => { fetchSubFacilities()        }, [fetchSubFacilities])
  useEffect(() => { fetchSubAmenities()         }, [fetchSubAmenities])
  useEffect(() => { fetchProjectFacilities()    }, [fetchProjectFacilities])
  useEffect(() => { fetchProjectAmenities()     }, [fetchProjectAmenities])
  useEffect(() => { fetchProjectSubFacilities() }, [fetchProjectSubFacilities])
  useEffect(() => { fetchProjectSubAmenities()  }, [fetchProjectSubAmenities])

  useEffect(() => { fetchFacilities(dFacility || undefined)           }, [dFacility,     fetchFacilities])
  useEffect(() => { fetchAmenities(dAmenity || undefined)             }, [dAmenity,      fetchAmenities])
  useEffect(() => { fetchSubFacilities(dSubFacility || undefined)     }, [dSubFacility,  fetchSubFacilities])
  useEffect(() => { fetchSubAmenities(dSubAmenity || undefined)       }, [dSubAmenity,   fetchSubAmenities])
  useEffect(() => { fetchProjectFacilities(dPFacility || undefined)       }, [dPFacility,    fetchProjectFacilities])
  useEffect(() => { fetchProjectAmenities(dPAmenity || undefined)         }, [dPAmenity,     fetchProjectAmenities])
  useEffect(() => { fetchProjectSubFacilities(dPSubFacility || undefined) }, [dPSubFacility, fetchProjectSubFacilities])
  useEffect(() => { fetchProjectSubAmenities(dPSubAmenity || undefined)   }, [dPSubAmenity,  fetchProjectSubAmenities])

  async function handleAdd(
    type: EntityType, input: string, clearInput: () => void,
    setter: React.Dispatch<React.SetStateAction<Item[]>>,
    setAdding: React.Dispatch<React.SetStateAction<boolean>>
  ) {
    const name = input.trim()
    if (!name) return
    setAdding(true)
    try {
      const item = await apiFetch<Item>(`/api/${ENTITY_ENDPOINT[type]}`, { method: "POST", body: JSON.stringify({ name }) })
      setter((prev) => [item, ...(Array.isArray(prev) ? prev : [])])
      clearInput()
      toast.success(`${labelFor(type)} added.`)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to add.")
    } finally {
      setAdding(false)
    }
  }

  const openDeleteModal = (item: Item, type: EntityType) =>
    setDeleteModal({ isOpen: true, id: item._id, name: item.name, type })

  const handleDeleteConfirm = async () => {
    const { id, type } = deleteModal
    setIsDeleting(true)
    try {
      await apiFetch(`/api/${ENTITY_ENDPOINT[type]}/${id}`, { method: "DELETE" })
      const map: Record<EntityType, React.Dispatch<React.SetStateAction<Item[]>>> = {
        "facility": setFacilities, "amenity": setAmenities,
        "sub-facility": setSubFacilities, "sub-amenity": setSubAmenities,
        "project-facility": setProjectFacilities, "project-amenity": setProjectAmenities,
        "project-sub-facility": setProjectSubFacilities, "project-sub-amenity": setProjectSubAmenities,
      }
      map[type]((prev) => (Array.isArray(prev) ? prev : []).filter((i) => i._id !== id))
      toast.success(`${labelFor(type)} deleted.`)
      setDeleteModal(EMPTY_DELETE)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleEditSave(type: EntityType) {
    const editMap: Record<EntityType, EditState | null> = {
      "facility": facilityEdit, "amenity": amenityEdit,
      "sub-facility": subFacilityEdit, "sub-amenity": subAmenityEdit,
      "project-facility": projectFacilityEdit, "project-amenity": projectAmenityEdit,
      "project-sub-facility": projectSubFacilityEdit, "project-sub-amenity": projectSubAmenityEdit,
    }
    const setLoadingMap: Record<EntityType, React.Dispatch<React.SetStateAction<boolean>>> = {
      "facility": setIsSavingFacility, "amenity": setIsSavingAmenity,
      "sub-facility": setIsSavingSubFacility, "sub-amenity": setIsSavingSubAmenity,
      "project-facility": setIsSavingProjectFacility, "project-amenity": setIsSavingProjectAmenity,
      "project-sub-facility": setIsSavingProjectSubFacility, "project-sub-amenity": setIsSavingProjectSubAmenity,
    }
    const setEditMap: Record<EntityType, React.Dispatch<React.SetStateAction<EditState | null>>> = {
      "facility": setFacilityEdit, "amenity": setAmenityEdit,
      "sub-facility": setSubFacilityEdit, "sub-amenity": setSubAmenityEdit,
      "project-facility": setProjectFacilityEdit, "project-amenity": setProjectAmenityEdit,
      "project-sub-facility": setProjectSubFacilityEdit, "project-sub-amenity": setProjectSubAmenityEdit,
    }
    const setterMap: Record<EntityType, React.Dispatch<React.SetStateAction<Item[]>>> = {
      "facility": setFacilities, "amenity": setAmenities,
      "sub-facility": setSubFacilities, "sub-amenity": setSubAmenities,
      "project-facility": setProjectFacilities, "project-amenity": setProjectAmenities,
      "project-sub-facility": setProjectSubFacilities, "project-sub-amenity": setProjectSubAmenities,
    }
    const editState = editMap[type]
    if (!editState?.value.trim()) return
    setLoadingMap[type](true)
    try {
      const updated = await apiFetch<Item>(`/api/${ENTITY_ENDPOINT[type]}/${editState.id}`, {
        method: "PATCH", body: JSON.stringify({ name: editState.value.trim() }),
      })
      setterMap[type]((prev) => (Array.isArray(prev) ? prev : []).map((i) => i._id === updated._id ? updated : i))
      toast.success(`${labelFor(type)} updated.`)
      setEditMap[type](null)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update.")
    } finally {
      setLoadingMap[type](false)
    }
  }

  const devTotal  = facilities.length + amenities.length + subFacilities.length + subAmenities.length
  const projTotal = projectFacilities.length + projectAmenities.length + projectSubFacilities.length + projectSubAmenities.length

  return (
    <div className="min-h-screen bg-slate-50/80">
      <Sidebar />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-6 lg:p-8">

          {/* Page header */}
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-1.5">
                Configuration
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                Facilities &amp; Amenities
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Manage features across all developments and projects
              </p>
            </div>

            {/* Summary pills */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="flex items-center gap-2 bg-white border border-border rounded-xl px-3 py-2 shadow-sm">
                <div className="h-2 w-2 rounded-full bg-blue-500" />
                <span className="text-xs font-medium text-muted-foreground">Development</span>
                <span className="text-xs font-bold text-foreground tabular-nums">{devTotal}</span>
              </div>
              <div className="flex items-center gap-2 bg-white border border-border rounded-xl px-3 py-2 shadow-sm">
                <div className="h-2 w-2 rounded-full bg-teal-500" />
                <span className="text-xs font-medium text-muted-foreground">Project</span>
                <span className="text-xs font-bold text-foreground tabular-nums">{projTotal}</span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1.5 bg-slate-100/80 rounded-2xl p-1.5 w-fit mb-7 border border-border/50">
            <TabButton active={activeTab === "development"} onClick={() => setActiveTab("development")} count={devTotal}>
              <Building2 className="h-3.5 w-3.5" />
              Development
            </TabButton>
            <TabButton active={activeTab === "project"} onClick={() => setActiveTab("project")} count={projTotal}>
              <FolderOpen className="h-3.5 w-3.5" />
              Project
            </TabButton>
          </div>

          {/* Development tab — 4 columns */}
          {activeTab === "development" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <FacilityCard
                title="Development Facilities" shortTitle="Facilities"
                icon={<Building2 className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-blue-500 to-blue-600"
                count={facilities.length} items={facilities} isLoading={facilitiesLoading}
                addInput={facilityInput} searchInput={facilitySearch} isAdding={isAddingFacility}
                editState={facilityEdit} isSavingEdit={isSavingFacility}
                onAddInputChange={setFacilityInput} onSearchChange={setFacilitySearch}
                onAdd={() => handleAdd("facility", facilityInput, () => setFacilityInput(""), setFacilities, setIsAddingFacility)}
                onDeleteClick={(item) => openDeleteModal(item, "facility")}
                onEditStart={(item) => setFacilityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setFacilityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("facility")} onEditCancel={() => setFacilityEdit(null)}
                placeholder="e.g. Swimming Pool"
              />
              <FacilityCard
                title="Development Amenities" shortTitle="Amenities"
                icon={<Waves className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
                count={amenities.length} items={amenities} isLoading={amenitiesLoading}
                addInput={amenityInput} searchInput={amenitySearch} isAdding={isAddingAmenity}
                editState={amenityEdit} isSavingEdit={isSavingAmenity}
                onAddInputChange={setAmenityInput} onSearchChange={setAmenitySearch}
                onAdd={() => handleAdd("amenity", amenityInput, () => setAmenityInput(""), setAmenities, setIsAddingAmenity)}
                onDeleteClick={(item) => openDeleteModal(item, "amenity")}
                onEditStart={(item) => setAmenityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setAmenityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("amenity")} onEditCancel={() => setAmenityEdit(null)}
                placeholder="e.g. Rooftop Garden"
              />
              <FacilityCard
                title="Development Sub Facilities" shortTitle="Sub Facilities"
                icon={<LayoutList className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-violet-500 to-violet-600"
                count={subFacilities.length} items={subFacilities} isLoading={subFacilitiesLoading}
                addInput={subFacilityInput} searchInput={subFacilitySearch} isAdding={isAddingSubFacility}
                editState={subFacilityEdit} isSavingEdit={isSavingSubFacility}
                onAddInputChange={setSubFacilityInput} onSearchChange={setSubFacilitySearch}
                onAdd={() => handleAdd("sub-facility", subFacilityInput, () => setSubFacilityInput(""), setSubFacilities, setIsAddingSubFacility)}
                onDeleteClick={(item) => openDeleteModal(item, "sub-facility")}
                onEditStart={(item) => setSubFacilityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setSubFacilityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("sub-facility")} onEditCancel={() => setSubFacilityEdit(null)}
                placeholder="e.g. Steam Room"
              />
              <FacilityCard
                title="Development Sub Amenities" shortTitle="Sub Amenities"
                icon={<Sparkles className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-amber-500 to-orange-500"
                count={subAmenities.length} items={subAmenities} isLoading={subAmenitiesLoading}
                addInput={subAmenityInput} searchInput={subAmenitySearch} isAdding={isAddingSubAmenity}
                editState={subAmenityEdit} isSavingEdit={isSavingSubAmenity}
                onAddInputChange={setSubAmenityInput} onSearchChange={setSubAmenitySearch}
                onAdd={() => handleAdd("sub-amenity", subAmenityInput, () => setSubAmenityInput(""), setSubAmenities, setIsAddingSubAmenity)}
                onDeleteClick={(item) => openDeleteModal(item, "sub-amenity")}
                onEditStart={(item) => setSubAmenityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setSubAmenityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("sub-amenity")} onEditCancel={() => setSubAmenityEdit(null)}
                placeholder="e.g. Herb Garden"
              />
            </div>
          )}

          {/* Project tab — 4 columns */}
          {activeTab === "project" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <FacilityCard
                title="Project Facilities" shortTitle="Facilities"
                icon={<FolderOpen className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-sky-500 to-sky-600"
                count={projectFacilities.length} items={projectFacilities} isLoading={projectFacilitiesLoading}
                addInput={projectFacilityInput} searchInput={projectFacilitySearch} isAdding={isAddingProjectFacility}
                editState={projectFacilityEdit} isSavingEdit={isSavingProjectFacility}
                onAddInputChange={setProjectFacilityInput} onSearchChange={setProjectFacilitySearch}
                onAdd={() => handleAdd("project-facility", projectFacilityInput, () => setProjectFacilityInput(""), setProjectFacilities, setIsAddingProjectFacility)}
                onDeleteClick={(item) => openDeleteModal(item, "project-facility")}
                onEditStart={(item) => setProjectFacilityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setProjectFacilityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("project-facility")} onEditCancel={() => setProjectFacilityEdit(null)}
                placeholder="e.g. Conference Room"
              />
              <FacilityCard
                title="Project Amenities" shortTitle="Amenities"
                icon={<Waves className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-teal-500 to-teal-600"
                count={projectAmenities.length} items={projectAmenities} isLoading={projectAmenitiesLoading}
                addInput={projectAmenityInput} searchInput={projectAmenitySearch} isAdding={isAddingProjectAmenity}
                editState={projectAmenityEdit} isSavingEdit={isSavingProjectAmenity}
                onAddInputChange={setProjectAmenityInput} onSearchChange={setProjectAmenitySearch}
                onAdd={() => handleAdd("project-amenity", projectAmenityInput, () => setProjectAmenityInput(""), setProjectAmenities, setIsAddingProjectAmenity)}
                onDeleteClick={(item) => openDeleteModal(item, "project-amenity")}
                onEditStart={(item) => setProjectAmenityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setProjectAmenityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("project-amenity")} onEditCancel={() => setProjectAmenityEdit(null)}
                placeholder="e.g. Sky Lounge"
              />
              <FacilityCard
                title="Project Sub Facilities" shortTitle="Sub Facilities"
                icon={<LayoutList className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-indigo-500 to-indigo-600"
                count={projectSubFacilities.length} items={projectSubFacilities} isLoading={projectSubFacilitiesLoading}
                addInput={projectSubFacilityInput} searchInput={projectSubFacilitySearch} isAdding={isAddingProjectSubFacility}
                editState={projectSubFacilityEdit} isSavingEdit={isSavingProjectSubFacility}
                onAddInputChange={setProjectSubFacilityInput} onSearchChange={setProjectSubFacilitySearch}
                onAdd={() => handleAdd("project-sub-facility", projectSubFacilityInput, () => setProjectSubFacilityInput(""), setProjectSubFacilities, setIsAddingProjectSubFacility)}
                onDeleteClick={(item) => openDeleteModal(item, "project-sub-facility")}
                onEditStart={(item) => setProjectSubFacilityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setProjectSubFacilityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("project-sub-facility")} onEditCancel={() => setProjectSubFacilityEdit(null)}
                placeholder="e.g. Private Meeting Pod"
              />
              <FacilityCard
                title="Project Sub Amenities" shortTitle="Sub Amenities"
                icon={<Sparkles className="h-4 w-4" />}
                gradient="bg-gradient-to-br from-rose-500 to-pink-600"
                count={projectSubAmenities.length} items={projectSubAmenities} isLoading={projectSubAmenitiesLoading}
                addInput={projectSubAmenityInput} searchInput={projectSubAmenitySearch} isAdding={isAddingProjectSubAmenity}
                editState={projectSubAmenityEdit} isSavingEdit={isSavingProjectSubAmenity}
                onAddInputChange={setProjectSubAmenityInput} onSearchChange={setProjectSubAmenitySearch}
                onAdd={() => handleAdd("project-sub-amenity", projectSubAmenityInput, () => setProjectSubAmenityInput(""), setProjectSubAmenities, setIsAddingProjectSubAmenity)}
                onDeleteClick={(item) => openDeleteModal(item, "project-sub-amenity")}
                onEditStart={(item) => setProjectSubAmenityEdit({ id: item._id, value: item.name })}
                onEditChange={(v) => setProjectSubAmenityEdit((p) => p ? { ...p, value: v } : null)}
                onEditSave={() => handleEditSave("project-sub-amenity")} onEditCancel={() => setProjectSubAmenityEdit(null)}
                placeholder="e.g. Zen Corner"
              />
            </div>
          )}

        </div>
      </main>

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title={`Delete ${labelFor(deleteModal.type)}`}
        description={`Are you sure you want to delete this ${deleteModal.type.replace(/-/g, " ")}? This action cannot be undone.`}
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(EMPTY_DELETE)}
      />
    </div>
  )
}