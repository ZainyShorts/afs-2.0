// src/components/add-project-modal.tsx
"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MultiSelect, SelectOption } from "@/components/ui/multi-select"
import {
  X,
  Building2,
  AlertCircle,
  Pencil,
  Plus,
  Layers,
  CalendarDays,
  DollarSign,
  Wrench,
  ChevronRight,
} from "lucide-react"
import { toast } from "sonner"
import type { ProjectFormData } from "@/hooks/useProjects"
import {
  PLOT_PERMISSIONS,
  PROJECT_LEGAL_STATUS,
  PROJECT_COMPLETION_STATUS,
  SALES_STATUS,
} from "@/lib/enums"
import { SearchableSelect, type SearchableOption } from "@/components/ui/searchable-select"

// ─── Types ─────────────────────────────────────────────────────
export type ModalMode = "add" | "edit"

interface AddProjectModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: ProjectFormData) => Promise<void>
  isLoading?: boolean
  error?: string | null
  initialData?: ProjectFormData | null
  mode?: ModalMode
}

interface DBItem {
  _id: string
  name: string
}

// ─── Empty form ─────────────────────────────────────────────────
const EMPTY_FORM: ProjectFormData = {
  masterLocationId: "",         // ← NEW
  masterLocation: "",
  projectName: "",
  basement: "",
  ground: "",
  podium: "",
  floors: "",
  plotPermission1: "",
  plotPermission2: "",
  plotPermission3: "",
  plotPermission4: "",
  plotPermission5: "",
  plotNumber: "",
  far: "",
  plotSizeSqFt: "",
  plotBuaSqFt: "",
  launchDate: "",
  completionDate: "",
  projectLegalStatus: "",
  projectCompletionStatus: "",
  salesStatus: "",
  downPayment: "",
  duringConstruction: "",
  uponCompletion: "",
  postHandover: "",
  facilities: [],
  facilityNames: [],
  subFacilities: [],
  subFacilityNames: [],
  amenities: [],
  amenityNames: [],
  subAmenities: [],
  subAmenityNames: [],
  costPlotAed: "",
  costConstructionAed: "",
  costSellingAed: "",
  costOtherAed: "",
  costTotalAed: "",
  costTotalPerSqFt: "",
  developerName: "",
}

// ─── Tab config ─────────────────────────────────────────────────
type TabId = "basic" | "structure" | "details" | "costs" | "facilities"

const TABS: { id: TabId; label: string; icon: React.ReactNode; color: string }[] = [
  { id: "basic",      label: "Basic Info",  icon: <Building2 className="h-4 w-4" />,   color: "text-primary" },
  { id: "structure",  label: "Structure",   icon: <Layers className="h-4 w-4" />,       color: "text-violet-600" },
  { id: "details",    label: "Details",     icon: <CalendarDays className="h-4 w-4" />, color: "text-orange-600" },
  { id: "costs",      label: "Costs",       icon: <DollarSign className="h-4 w-4" />,   color: "text-teal-600" },
  { id: "facilities", label: "Facilities",  icon: <Wrench className="h-4 w-4" />,       color: "text-pink-600" },
]

// ─── Sub-helpers ────────────────────────────────────────────────
function SubHeader({ title }: { title: string }) {
  return (
    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 mt-1">
      {title}
    </p>
  )
}

function PermSelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Select
        value={value || "__none__"}
        onValueChange={(v) => onChange(v === "__none__" ? "" : v)}
      >
        <SelectTrigger className="bg-white h-9 text-sm">
          <SelectValue placeholder="Select…" />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value="__none__">— None —</SelectItem>
          {PLOT_PERMISSIONS.map((p) => (
            <SelectItem key={p} value={p}>
              {p}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

// ─── API fetch helpers ──────────────────────────────────────────

/**
 * Fetches location options and includes the location _id as `id` on each option.
 * This lets the modal store masterLocationId alongside the display name.
 */
async function fetchLocationOptions(search: string): Promise<SearchableOption[]> {
  const params = new URLSearchParams({ limit: "30" })
  if (search) params.set("search", search)
  const res = await fetch(`/api/locations?${params}`)
  if (!res.ok) return []
  const json = await res.json()
  return (json.locations ?? []).map((loc: any) => ({
    value: loc.developmentEnglishName,
    label: loc.developmentEnglishName,
    sublabel: [loc.city, loc.country].filter(Boolean).join(", "),
    id: loc._id,                // ← carry the location's _id
  }))
}

async function fetchDeveloperOptions(search: string): Promise<SearchableOption[]> {
  const params = new URLSearchParams({ limit: "30" })
  if (search) params.set("search", search)
  const res = await fetch(`/api/contacts/search?${params}`)
  if (!res.ok) return []
  const json = await res.json()
  const seen = new Set<string>()
  const options: SearchableOption[] = []
  for (const c of json.data ?? []) {
    if (c.companyName && !seen.has(c.companyName)) {
      seen.add(c.companyName)
      options.push({
        value: c.companyName,
        label: c.companyName,
        sublabel: c.contactName || undefined,
      })
    }
  }
  return options
}

// ─── Resolve stored IDs against a loaded list ──────────────────
function resolveAgainstList(
  storedIds: string[],
  list: DBItem[]
): SelectOption[] {
  return storedIds
    .map((id) => {
      const found = list.find((x) => x._id === id)
      return found ? { _id: found._id, name: found.name } : null
    })
    .filter(Boolean) as SelectOption[]
}

// ─── Main component ─────────────────────────────────────────────
export function AddProjectModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  error = null,
  initialData = null,
  mode = "add",
}: AddProjectModalProps) {
  const [activeTab, setActiveTab] = useState<TabId>("basic")
  const [form, setForm] = useState<ProjectFormData>(() =>
    initialData ? { ...EMPTY_FORM, ...initialData } : EMPTY_FORM
  )
  const [localError, setLocalError] = useState<string | null>(null)

  // ── Facilities state ──────────────────────────────────────────
  const [facilities, setFacilities] = useState<DBItem[]>([])
  const [facilitiesLoading, setFacilitiesLoading] = useState(false)
  const [selectedFacilities, setSelectedFacilities] = useState<SelectOption[]>([])

  // ── Sub-Facilities state ──────────────────────────────────────
  const [subFacilities, setSubFacilities] = useState<DBItem[]>([])
  const [subFacilitiesLoading, setSubFacilitiesLoading] = useState(false)
  const [selectedSubFacilities, setSelectedSubFacilities] = useState<SelectOption[]>([])

  // ── Amenities state ───────────────────────────────────────────
  const [amenities, setAmenities] = useState<DBItem[]>([])
  const [amenitiesLoading, setAmenitiesLoading] = useState(false)
  const [selectedAmenities, setSelectedAmenities] = useState<SelectOption[]>([])

  // ── Sub-Amenities state ───────────────────────────────────────
  const [subAmenities, setSubAmenities] = useState<DBItem[]>([])
  const [subAmenitiesLoading, setSubAmenitiesLoading] = useState(false)
  const [selectedSubAmenities, setSelectedSubAmenities] = useState<SelectOption[]>([])

  // Track whether user has manually changed selections (prevent re-seeding)
  const userChangedRef = useRef({
    facilities: false,
    subFacilities: false,
    amenities: false,
    subAmenities: false,
  })

  const fetchLocations  = useCallback(fetchLocationOptions, [])
  const fetchDevelopers = useCallback(fetchDeveloperOptions, [])

  // ── Fetch helpers ─────────────────────────────────────────────
  const fetchFacilitiesList = useCallback(async (search?: string) => {
    setFacilitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res  = await fetch(`/api/project-facilities${params}`)
      const json = await res.json()
      setFacilities(Array.isArray(json.data) ? json.data : [])
    } catch {
      toast.error("Failed to load facilities")
      setFacilities([])
    } finally {
      setFacilitiesLoading(false)
    }
  }, [])

  const fetchSubFacilitiesList = useCallback(async (search?: string) => {
    setSubFacilitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res  = await fetch(`/api/project-sub-facilities${params}`)
      const json = await res.json()
      setSubFacilities(Array.isArray(json.data) ? json.data : [])
    } catch {
      toast.error("Failed to load sub facilities")
      setSubFacilities([])
    } finally {
      setSubFacilitiesLoading(false)
    }
  }, [])

  const fetchAmenitiesList = useCallback(async (search?: string) => {
    setAmenitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res  = await fetch(`/api/project-amenities${params}`)
      const json = await res.json()
      setAmenities(Array.isArray(json.data) ? json.data : [])
    } catch {
      toast.error("Failed to load amenities")
      setAmenities([])
    } finally {
      setAmenitiesLoading(false)
    }
  }, [])

  const fetchSubAmenitiesList = useCallback(async (search?: string) => {
    setSubAmenitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res  = await fetch(`/api/project-sub-amenities${params}`)
      const json = await res.json()
      setSubAmenities(Array.isArray(json.data) ? json.data : [])
    } catch {
      toast.error("Failed to load sub amenities")
      setSubAmenities([])
    } finally {
      setSubAmenitiesLoading(false)
    }
  }, [])

  const handleFacilitySearch    = useCallback(async (s?: string) => { if (!s && facilities.length    > 0) return; await fetchFacilitiesList(s)    }, [facilities.length,    fetchFacilitiesList])
  const handleSubFacilitySearch = useCallback(async (s?: string) => { if (!s && subFacilities.length > 0) return; await fetchSubFacilitiesList(s) }, [subFacilities.length, fetchSubFacilitiesList])
  const handleAmenitySearch     = useCallback(async (s?: string) => { if (!s && amenities.length     > 0) return; await fetchAmenitiesList(s)     }, [amenities.length,     fetchAmenitiesList])
  const handleSubAmenitySearch  = useCallback(async (s?: string) => { if (!s && subAmenities.length  > 0) return; await fetchSubAmenitiesList(s)  }, [subAmenities.length,  fetchSubAmenitiesList])

  // ── Reset on open ─────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return

    setForm(initialData ? { ...EMPTY_FORM, ...initialData } : EMPTY_FORM)
    setLocalError(null)
    setActiveTab("basic")

    userChangedRef.current = {
      facilities: false,
      subFacilities: false,
      amenities: false,
      subAmenities: false,
    }

    setSelectedFacilities([])
    setSelectedSubFacilities([])
    setSelectedAmenities([])
    setSelectedSubAmenities([])

    fetchFacilitiesList()
    fetchSubFacilitiesList()
    fetchAmenitiesList()
    fetchSubAmenitiesList()
  }, [isOpen, initialData, fetchFacilitiesList, fetchSubFacilitiesList, fetchAmenitiesList, fetchSubAmenitiesList])

  // ── Seed facilities once list loads ───────────────────────────
  useEffect(() => {
    if (!initialData || facilities.length === 0 || userChangedRef.current.facilities) return
    const storedIds = (initialData.facilities ?? []) as string[]
    if (storedIds.length === 0) return
    const resolved = resolveAgainstList(storedIds, facilities)
    setSelectedFacilities(resolved)
    setForm((prev) => ({
      ...prev,
      facilities:    resolved.map((f) => f._id),
      facilityNames: resolved.map((f) => f.name),
    }))
  }, [facilities, initialData])

  // ── Seed sub-facilities once list loads ───────────────────────
  useEffect(() => {
    if (!initialData || subFacilities.length === 0 || userChangedRef.current.subFacilities) return
    const storedIds = (initialData.subFacilities ?? []) as string[]
    if (storedIds.length === 0) return
    const resolved = resolveAgainstList(storedIds, subFacilities)
    setSelectedSubFacilities(resolved)
    setForm((prev) => ({
      ...prev,
      subFacilities:    resolved.map((f) => f._id),
      subFacilityNames: resolved.map((f) => f.name),
    }))
  }, [subFacilities, initialData])

  // ── Seed amenities once list loads ────────────────────────────
  useEffect(() => {
    if (!initialData || amenities.length === 0 || userChangedRef.current.amenities) return
    const storedIds = (initialData.amenities ?? []) as string[]
    if (storedIds.length === 0) return
    const resolved = resolveAgainstList(storedIds, amenities)
    setSelectedAmenities(resolved)
    setForm((prev) => ({
      ...prev,
      amenities:    resolved.map((a) => a._id),
      amenityNames: resolved.map((a) => a.name),
    }))
  }, [amenities, initialData])

  // ── Seed sub-amenities once list loads ────────────────────────
  useEffect(() => {
    if (!initialData || subAmenities.length === 0 || userChangedRef.current.subAmenities) return
    const storedIds = (initialData.subAmenities ?? []) as string[]
    if (storedIds.length === 0) return
    const resolved = resolveAgainstList(storedIds, subAmenities)
    setSelectedSubAmenities(resolved)
    setForm((prev) => ({
      ...prev,
      subAmenities:    resolved.map((a) => a._id),
      subAmenityNames: resolved.map((a) => a.name),
    }))
  }, [subAmenities, initialData])

  if (!isOpen) return null

  const set = <K extends keyof ProjectFormData>(field: K, value: ProjectFormData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setLocalError(null)
  }

  const validate = (): boolean => {
    if (!form.masterLocation.trim()) {
      setLocalError("Master Location is required.")
      setActiveTab("basic")
      return false
    }
    if (!form.projectName.trim()) {
      setLocalError("Project Name is required.")
      setActiveTab("basic")
      return false
    }
    return true
  }

  const isEdit       = mode === "edit"
  const displayError = error || localError

  // ── Render tab content ───────────────────────────────────────
  const renderContent = () => {
    switch (activeTab) {

      // ── BASIC ────────────────────────────────────────────────
      case "basic":
        return (
          <div className="space-y-6">
            <div>
              <SubHeader title="Project Information" />
              <div className="grid grid-cols-2 gap-4">

                {/* Master Location — stores both name and ID */}
                <div className="space-y-1.5">
                  <Label>
                    Master Location <span className="text-red-500">*</span>
                  </Label>
                  <SearchableSelect
                    placeholder="Search locations…"
                    value={form.masterLocation}
                    initialLabel={form.masterLocation}
                    onChange={(v, option) => {
                      // Store display name
                      set("masterLocation", v)
                      // Store the location _id for relational linking
                      // option?.id comes from the `id` field we added to SearchableOption
                      set("masterLocationId", (option as any)?.id ?? "")
                    }}
                    fetchOptions={fetchLocations}
                  />
                  {/* Show linked ID in edit mode so it's clear the link exists */}
                  {form.masterLocationId && (
                    <p className="text-[10px] text-muted-foreground font-mono">
                      Linked ID: {form.masterLocationId}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="projectName">
                    Project Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="projectName"
                    placeholder="e.g. Marina Towers"
                    value={form.projectName}
                    onChange={(e) => set("projectName", e.target.value)}
                    className="bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Developer Name</Label>
                  <SearchableSelect
                    placeholder="Search developers…"
                    value={form.developerName}
                    initialLabel={form.developerName}
                    onChange={(v) => set("developerName", v)}
                    fetchOptions={fetchDevelopers}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="plotNumber">Plot Number</Label>
                  <Input
                    id="plotNumber"
                    placeholder="e.g. P-1234"
                    value={form.plotNumber}
                    onChange={(e) => set("plotNumber", e.target.value)}
                    className="bg-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <SubHeader title="Plot Permissions (up to 5)" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <PermSelect
                    key={n}
                    label={`Permission ${n}`}
                    value={form[`plotPermission${n}` as keyof ProjectFormData] as string}
                    onChange={(v) => set(`plotPermission${n}` as keyof ProjectFormData, v)}
                  />
                ))}
              </div>
            </div>
          </div>
        )

      // ── STRUCTURE ────────────────────────────────────────────
      case "structure":
        return (
          <div className="space-y-6">
            <div>
              <SubHeader title="Building Levels" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {(["basement", "ground", "podium", "floors"] as const).map((field) => (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={field} className="capitalize">{field} (No.)</Label>
                    <Input
                      id={field}
                      type="number"
                      min="0"
                      placeholder="0"
                      value={form[field] as string}
                      onChange={(e) => set(field, e.target.value)}
                      className="bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <SubHeader title="Plot & Area" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="far">FAR</Label>
                  <Input id="far" type="number" min="0" step="0.01" placeholder="0.00" value={form.far as string} onChange={(e) => set("far", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="plotSizeSqFt">Plot Size (Sq. Ft.)</Label>
                  <Input id="plotSizeSqFt" type="number" min="0" placeholder="0" value={form.plotSizeSqFt as string} onChange={(e) => set("plotSizeSqFt", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="plotBuaSqFt">Plot BUA (Sq. Ft.)</Label>
                  <Input id="plotBuaSqFt" type="number" min="0" placeholder="0" value={form.plotBuaSqFt as string} onChange={(e) => set("plotBuaSqFt", e.target.value)} className="bg-white" />
                </div>
              </div>
            </div>
          </div>
        )

      // ── DETAILS ──────────────────────────────────────────────
      case "details":
        return (
          <div className="space-y-6">
            <div>
              <SubHeader title="Project Dates" />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="launchDate">Launch Date</Label>
                  <Input id="launchDate" type="date" value={form.launchDate} onChange={(e) => set("launchDate", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="completionDate">Completion Date</Label>
                  <Input id="completionDate" type="date" value={form.completionDate} onChange={(e) => set("completionDate", e.target.value)} className="bg-white" />
                </div>
              </div>
            </div>
            <div>
              <SubHeader title="Project Status" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>Legal Status</Label>
                  <Select value={form.projectLegalStatus || "__none__"} onValueChange={(v) => set("projectLegalStatus", v === "__none__" ? "" : v)}>
                    <SelectTrigger className="bg-white"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— None —</SelectItem>
                      {PROJECT_LEGAL_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Completion Status</Label>
                  <Select value={form.projectCompletionStatus || "__none__"} onValueChange={(v) => set("projectCompletionStatus", v === "__none__" ? "" : v)}>
                    <SelectTrigger className="bg-white"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— None —</SelectItem>
                      {PROJECT_COMPLETION_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Sales Status</Label>
                  <Select value={form.salesStatus || "__none__"} onValueChange={(v) => set("salesStatus", v === "__none__" ? "" : v)}>
                    <SelectTrigger className="bg-white"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— None —</SelectItem>
                      {SALES_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <div>
              <SubHeader title="Payment Plan (%)" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {(
                  [
                    ["downPayment",        "Down Payment"],
                    ["duringConstruction", "During Construction"],
                    ["uponCompletion",     "Upon Completion"],
                    ["postHandover",       "Post Handover"],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={field}>{label} (%)</Label>
                    <Input id={field} type="number" min="0" max="100" placeholder="0" value={form[field] as string} onChange={(e) => set(field, e.target.value)} className="bg-white" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )

      // ── COSTS ────────────────────────────────────────────────
      case "costs":
        return (
          <div className="space-y-6">
            <SubHeader title="Project Costs (AED)" />
            <div className="grid grid-cols-2 gap-4">
              {(
                [
                  ["costPlotAed",         "Cost Plot (AED)"],
                  ["costConstructionAed", "Cost Construction (AED)"],
                  ["costSellingAed",      "Cost Selling (AED)"],
                  ["costOtherAed",        "Cost Other (AED)"],
                  ["costTotalAed",        "Cost Total (AED)"],
                  ["costTotalPerSqFt",    "Cost Per Sq. Ft."],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1.5">
                  <Label htmlFor={field}>{label}</Label>
                  <Input id={field} type="number" min="0" placeholder="0" value={form[field] as string} onChange={(e) => set(field, e.target.value)} className="bg-white" />
                </div>
              ))}
            </div>
          </div>
        )

      // ── FACILITIES & AMENITIES ────────────────────────────────
      case "facilities":
        return (
          <div className="space-y-8">

            {/* ── Facilities ── */}
            <div className="space-y-3">
              <SubHeader title="Facilities" />
              <div className="space-y-2">
                <Label>Select Project Facilities</Label>
                <MultiSelect
                  label="Facilities"
                  options={facilities}
                  selected={selectedFacilities}
                  onChange={(sel) => {
                    userChangedRef.current.facilities = true
                    setSelectedFacilities(sel)
                    set("facilities",    sel.map((f) => f._id)  as any)
                    set("facilityNames", sel.map((f) => f.name) as any)
                  }}
                  onSearch={handleFacilitySearch}
                  loading={facilitiesLoading}
                  placeholder="Search facilities…"
                />
                {selectedFacilities.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {selectedFacilities.length} facilit{selectedFacilities.length === 1 ? "y" : "ies"} selected —{" "}
                    <span className="text-muted-foreground/70">{selectedFacilities.map((f) => f.name).join(", ")}</span>
                  </p>
                )}
              </div>
            </div>

            {/* ── Sub Facilities ── */}
            <div className="space-y-3">
              <SubHeader title="Sub Facilities" />
              <div className="space-y-2">
                <Label>Select Project Sub Facilities</Label>
                <MultiSelect
                  label="Sub Facilities"
                  options={subFacilities}
                  selected={selectedSubFacilities}
                  onChange={(sel) => {
                    userChangedRef.current.subFacilities = true
                    setSelectedSubFacilities(sel)
                    set("subFacilities",    sel.map((f) => f._id)  as any)
                    set("subFacilityNames", sel.map((f) => f.name) as any)
                  }}
                  onSearch={handleSubFacilitySearch}
                  loading={subFacilitiesLoading}
                  placeholder="Search sub facilities…"
                />
                {selectedSubFacilities.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {selectedSubFacilities.length} sub facilit{selectedSubFacilities.length === 1 ? "y" : "ies"} selected —{" "}
                    <span className="text-muted-foreground/70">{selectedSubFacilities.map((f) => f.name).join(", ")}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-border" />

            {/* ── Amenities ── */}
            <div className="space-y-3">
              <SubHeader title="Amenities" />
              <div className="space-y-2">
                <Label>Select Project Amenities</Label>
                <MultiSelect
                  label="Amenities"
                  options={amenities}
                  selected={selectedAmenities}
                  onChange={(sel) => {
                    userChangedRef.current.amenities = true
                    setSelectedAmenities(sel)
                    set("amenities",    sel.map((a) => a._id)  as any)
                    set("amenityNames", sel.map((a) => a.name) as any)
                  }}
                  onSearch={handleAmenitySearch}
                  loading={amenitiesLoading}
                  placeholder="Search amenities…"
                />
                {selectedAmenities.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {selectedAmenities.length} amenit{selectedAmenities.length === 1 ? "y" : "ies"} selected —{" "}
                    <span className="text-muted-foreground/70">{selectedAmenities.map((a) => a.name).join(", ")}</span>
                  </p>
                )}
              </div>
            </div>

            {/* ── Sub Amenities ── */}
            <div className="space-y-3">
              <SubHeader title="Sub Amenities" />
              <div className="space-y-2">
                <Label>Select Project Sub Amenities</Label>
                <MultiSelect
                  label="Sub Amenities"
                  options={subAmenities}
                  selected={selectedSubAmenities}
                  onChange={(sel) => {
                    userChangedRef.current.subAmenities = true
                    setSelectedSubAmenities(sel)
                    set("subAmenities",    sel.map((a) => a._id)  as any)
                    set("subAmenityNames", sel.map((a) => a.name) as any)
                  }}
                  onSearch={handleSubAmenitySearch}
                  loading={subAmenitiesLoading}
                  placeholder="Search sub amenities…"
                />
                {selectedSubAmenities.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {selectedSubAmenities.length} sub amenit{selectedSubAmenities.length === 1 ? "y" : "ies"} selected —{" "}
                    <span className="text-muted-foreground/70">{selectedSubAmenities.map((a) => a.name).join(", ")}</span>
                  </p>
                )}
              </div>
            </div>

          </div>
        )
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={isLoading ? undefined : onClose}
      />

      <div className="relative z-10 w-full max-w-5xl mx-4 min-h-[70vh] max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-border overflow-hidden flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${isEdit ? "bg-amber-100" : "bg-primary/10"}`}>
              {isEdit ? <Pencil className="h-5 w-5 text-amber-600" /> : <Plus className="h-5 w-5 text-primary" />}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {isEdit ? "Edit Project" : "Add Project"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isEdit ? "Update the project's details" : "Fill in the details to create a new project"}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={isLoading} className="p-2 rounded-lg hover:bg-accent transition-colors disabled:opacity-50">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* Error banner */}
        {displayError && (
          <div className="flex items-start gap-3 px-6 py-3 bg-red-50 border-b border-red-200 flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900">Error</p>
              <p className="text-sm text-red-700">{displayError}</p>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex flex-1 overflow-hidden min-h-0">

          {/* Left sidebar */}
          <div className="w-48 flex-shrink-0 border-r border-border bg-muted/20 py-4 overflow-y-auto">
            <p className="px-4 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Sections</p>
            <nav className="space-y-0.5 px-2">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? "bg-white shadow-sm text-foreground border border-border/60"
                        : "text-muted-foreground hover:bg-white/60 hover:text-foreground"
                    }`}
                  >
                    <span className={isActive ? tab.color : ""}>{tab.icon}</span>
                    <span className="flex-1 text-left">{tab.label}</span>
                    {isActive && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
                  </button>
                )
              })}
            </nav>
            <div className="px-4 mt-6">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">Progress</p>
              <div className="flex gap-1.5">
                {TABS.map((tab) => (
                  <div
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`h-1.5 flex-1 rounded-full cursor-pointer transition-colors ${activeTab === tab.id ? "bg-primary" : "bg-border"}`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center gap-2 mb-6 pb-4 border-b border-border">
                <span className={TABS.find((t) => t.id === activeTab)?.color}>
                  {TABS.find((t) => t.id === activeTab)?.icon}
                </span>
                <h3 className="text-base font-semibold text-foreground">
                  {TABS.find((t) => t.id === activeTab)?.label}
                </h3>
              </div>
              {renderContent()}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-border bg-muted/30">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => {
              setForm(initialData ? { ...EMPTY_FORM, ...initialData } : EMPTY_FORM)
              setSelectedFacilities([])
              setSelectedSubFacilities([])
              setSelectedAmenities([])
              setSelectedSubAmenities([])
              userChangedRef.current = {
                facilities: false,
                subFacilities: false,
                amenities: false,
                subAmenities: false,
              }
              setLocalError(null)
            }}
          >
            {isEdit ? "Reset Changes" : "Clear Form"}
          </Button>

          <div className="flex items-center gap-3">
            <div className="flex gap-1 mr-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={TABS[0].id === activeTab}
                onClick={() => { const i = TABS.findIndex((t) => t.id === activeTab); if (i > 0) setActiveTab(TABS[i - 1].id) }}
                className="text-xs px-2"
              >
                ← Prev
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={TABS[TABS.length - 1].id === activeTab}
                onClick={() => { const i = TABS.findIndex((t) => t.id === activeTab); if (i < TABS.length - 1) setActiveTab(TABS[i + 1].id) }}
                className="text-xs px-2"
              >
                Next →
              </Button>
            </div>

            <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>

            <Button
              type="button"
              disabled={isLoading}
              className={isEdit ? "bg-amber-600 hover:bg-amber-700 text-white" : ""}
              onClick={async () => {
                setLocalError(null)
                if (!validate()) return
                try {
                  await onSubmit({
                    ...form,
                    facilities:       selectedFacilities.map((f) => f._id),
                    facilityNames:    selectedFacilities.map((f) => f.name),
                    subFacilities:    selectedSubFacilities.map((f) => f._id),
                    subFacilityNames: selectedSubFacilities.map((f) => f.name),
                    amenities:        selectedAmenities.map((a) => a._id),
                    amenityNames:     selectedAmenities.map((a) => a.name),
                    subAmenities:     selectedSubAmenities.map((a) => a._id),
                    subAmenityNames:  selectedSubAmenities.map((a) => a.name),
                  } as ProjectFormData)
                } catch (err) {
                  setLocalError(err instanceof Error ? err.message : "Failed to save project")
                }
              }}
            >
              {isLoading ? (
                <><Spinner className="h-4 w-4 mr-2" />{isEdit ? "Saving..." : "Adding..."}</>
              ) : (
                <>{isEdit ? <Pencil className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}{isEdit ? "Save Changes" : "Add Project"}</>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}