"use client"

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
import { X, Building, Ruler, DollarSign, AlertCircle, Layers, Pencil } from "lucide-react"
import { useState, useEffect, useCallback, useRef } from "react"
import { LocationFormData } from "@/hooks/useLocations"
import { toast } from "sonner"

// ─── Types ────────────────────────────────────────────────────
interface Item { _id: string; name: string }

export interface AddLocationModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: LocationFormData) => Promise<void>
  onUpdate?: (id: string, data: LocationFormData) => Promise<void>
  isLoading?: boolean
  error?: string | null
  editingLocation?: any | null
}

// ─── Constants ────────────────────────────────────────────────
const countries     = ["United Arab Emirates", "Saudi Arabia", "Qatar", "Bahrain", "Kuwait", "Oman"]
const cities        = ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Riyadh", "Jeddah", "Doha", "Manama"]
const qualityGrades = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))

// ─── Helpers ──────────────────────────────────────────────────
async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Request failed: ${res.status}`)
  return res.json()
}

function locationToFormData(loc: any): LocationFormData {
  return {
    country:                loc.country                ?? "",
    city:                   loc.city                   ?? "",
    roadLocation:           loc.roadLocation           ?? "",
    developmentEnglishName: loc.developmentEnglishName ?? "",
    developmentArabicName:  loc.developmentArabicName  ?? "",
    locationQuality:        loc.locationQuality        ?? "",
    subDevelopment:         loc.subDevelopment         ?? "",
    buaAreaSqft:            String(loc.buaAreaSqft            ?? ""),
    facilityAreaSqft:       String(loc.facilityAreaSqft       ?? ""),
    amenitiesAreaSqft:      String(loc.amenitiesAreaSqft      ?? ""),
    totalLandSizeSqft:      String(loc.totalLandSizeSqft      ?? ""),
    costLandAed:            String(loc.costLandAed            ?? ""),
    costInfrastructureAed:  String(loc.costInfrastructureAed  ?? ""),
    costOtherAed:           String(loc.costOtherAed           ?? ""),
    costTotalAed:           String(loc.costTotalAed           ?? ""),
    costTotalPerSqftAed:    String(loc.costTotalPerSqftAed    ?? ""),
    facilities:    [],
    amenities:     [],
    subFacilities: [],
    subAmenities:  [],
  }
}

const emptyFormData: LocationFormData = locationToFormData({})

function toSelectOption(raw: any): SelectOption | null {
  if (!raw) return null
  if (typeof raw === "object" && raw._id) return { _id: String(raw._id), name: raw.name ?? raw._id }
  if (typeof raw === "string" && raw.length > 0) return { _id: raw, name: raw }
  return null
}

// ─────────────────────────────────────────────────────────────
// ModalForm
// ─────────────────────────────────────────────────────────────
interface ModalFormProps {
  editingLocation: any | null
  onSubmit: (data: LocationFormData) => Promise<void>
  onUpdate?: (id: string, data: LocationFormData) => Promise<void>
  onClose: () => void
  isLoading: boolean
  externalError: string | null
}

function ModalForm({
  editingLocation,
  onSubmit,
  onUpdate,
  onClose,
  isLoading,
  externalError,
}: ModalFormProps) {
  const isEditMode = Boolean(editingLocation)

  const [formData, setFormData] = useState<LocationFormData>(() =>
    editingLocation ? locationToFormData(editingLocation) : emptyFormData
  )
  const [localError, setLocalError] = useState<string | null>(null)

  // ── Facilities ────────────────────────────────────────────────
  const [facilities,         setFacilities]         = useState<Item[]>([])
  const [facilitiesLoading,  setFacilitiesLoading]  = useState(false)
  const [selectedFacilities, setSelectedFacilities] = useState<SelectOption[]>(() =>
    editingLocation
      ? (editingLocation.facilities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
      : []
  )
  const facilitiesSeededRef = useRef(
    selectedFacilities.length > 0 && selectedFacilities.every((f) => f.name !== f._id)
  )

  // ── Amenities ─────────────────────────────────────────────────
  const [amenities,         setAmenities]         = useState<Item[]>([])
  const [amenitiesLoading,  setAmenitiesLoading]  = useState(false)
  const [selectedAmenities, setSelectedAmenities] = useState<SelectOption[]>(() =>
    editingLocation
      ? (editingLocation.amenities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
      : []
  )
  const amenitiesSeededRef = useRef(
    selectedAmenities.length > 0 && selectedAmenities.every((a) => a.name !== a._id)
  )

  // ── Sub-Facilities ────────────────────────────────────────────
  const [subFacilities,         setSubFacilities]         = useState<Item[]>([])
  const [subFacilitiesLoading,  setSubFacilitiesLoading]  = useState(false)
  const [selectedSubFacilities, setSelectedSubFacilities] = useState<SelectOption[]>(() =>
    editingLocation
      ? (editingLocation.subFacilities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
      : []
  )
  const subFacilitiesSeededRef = useRef(
    selectedSubFacilities.length > 0 && selectedSubFacilities.every((f) => f.name !== f._id)
  )

  // ── Sub-Amenities ─────────────────────────────────────────────
  const [subAmenities,         setSubAmenities]         = useState<Item[]>([])
  const [subAmenitiesLoading,  setSubAmenitiesLoading]  = useState(false)
  const [selectedSubAmenities, setSelectedSubAmenities] = useState<SelectOption[]>(() =>
    editingLocation
      ? (editingLocation.subAmenities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
      : []
  )
  const subAmenitiesSeededRef = useRef(
    selectedSubAmenities.length > 0 && selectedSubAmenities.every((a) => a.name !== a._id)
  )

  // ── Fetch functions ───────────────────────────────────────────
  const fetchFacilities = useCallback(async (search?: string) => {
    setFacilitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res = await apiFetch<{ success: boolean; data: Item[] }>(`/api/facilities${params}`)
      setFacilities(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load facilities.")
      setFacilities([])
    } finally {
      setFacilitiesLoading(false)
    }
  }, [])

  const fetchAmenities = useCallback(async (search?: string) => {
    setAmenitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res = await apiFetch<{ success: boolean; data: Item[] }>(`/api/amenities${params}`)
      setAmenities(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load amenities.")
      setAmenities([])
    } finally {
      setAmenitiesLoading(false)
    }
  }, [])

  const fetchSubFacilities = useCallback(async (search?: string) => {
    setSubFacilitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res = await apiFetch<{ success: boolean; data: Item[] }>(`/api/sub-facilities${params}`)
      setSubFacilities(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load sub facilities.")
      setSubFacilities([])
    } finally {
      setSubFacilitiesLoading(false)
    }
  }, [])

  const fetchSubAmenities = useCallback(async (search?: string) => {
    setSubAmenitiesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const res = await apiFetch<{ success: boolean; data: Item[] }>(`/api/sub-amenities${params}`)
      setSubAmenities(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load sub amenities.")
      setSubAmenities([])
    } finally {
      setSubAmenitiesLoading(false)
    }
  }, [])

  // ── Lag fix: skip re-fetch if already loaded and no search term ──
  const handleFacilitySearch = useCallback(async (search?: string) => {
    if (!search && facilities.length > 0) return
    await fetchFacilities(search)
  }, [facilities.length, fetchFacilities])

  const handleAmenitySearch = useCallback(async (search?: string) => {
    if (!search && amenities.length > 0) return
    await fetchAmenities(search)
  }, [amenities.length, fetchAmenities])

  const handleSubFacilitySearch = useCallback(async (search?: string) => {
    if (!search && subFacilities.length > 0) return
    await fetchSubFacilities(search)
  }, [subFacilities.length, fetchSubFacilities])

  const handleSubAmenitySearch = useCallback(async (search?: string) => {
    if (!search && subAmenities.length > 0) return
    await fetchSubAmenities(search)
  }, [subAmenities.length, fetchSubAmenities])

  // Fetch all lists once on mount
  useEffect(() => {
    fetchFacilities()
    fetchAmenities()
    fetchSubFacilities()
    fetchSubAmenities()
  }, [fetchFacilities, fetchAmenities, fetchSubFacilities, fetchSubAmenities])

  // ── Resolve bare-string IDs for facilities ────────────────────
  useEffect(() => {
    if (!editingLocation || facilitiesSeededRef.current || facilities.length === 0) return
    const rawIds: string[] = (editingLocation.facilities ?? []).map((f: any) =>
      typeof f === "object" ? String(f._id) : String(f)
    )
    const resolved = rawIds
      .map((id) => { const f = facilities.find((x) => x._id === id); return f ? { _id: f._id, name: f.name } : null })
      .filter(Boolean) as SelectOption[]
    if (resolved.length > 0) {
      setSelectedFacilities(resolved)
      facilitiesSeededRef.current = true
    }
  }, [facilities, editingLocation])

  // ── Resolve bare-string IDs for amenities ─────────────────────
  useEffect(() => {
    if (!editingLocation || amenitiesSeededRef.current || amenities.length === 0) return
    const rawIds: string[] = (editingLocation.amenities ?? []).map((a: any) =>
      typeof a === "object" ? String(a._id) : String(a)
    )
    const resolved = rawIds
      .map((id) => { const a = amenities.find((x) => x._id === id); return a ? { _id: a._id, name: a.name } : null })
      .filter(Boolean) as SelectOption[]
    if (resolved.length > 0) {
      setSelectedAmenities(resolved)
      amenitiesSeededRef.current = true
    }
  }, [amenities, editingLocation])

  // ── Resolve bare-string IDs for sub facilities ────────────────
  useEffect(() => {
    if (!editingLocation || subFacilitiesSeededRef.current || subFacilities.length === 0) return
    const rawIds: string[] = (editingLocation.subFacilities ?? []).map((f: any) =>
      typeof f === "object" ? String(f._id) : String(f)
    )
    const resolved = rawIds
      .map((id) => { const f = subFacilities.find((x) => x._id === id); return f ? { _id: f._id, name: f.name } : null })
      .filter(Boolean) as SelectOption[]
    if (resolved.length > 0) {
      setSelectedSubFacilities(resolved)
      subFacilitiesSeededRef.current = true
    }
  }, [subFacilities, editingLocation])

  // ── Resolve bare-string IDs for sub amenities ─────────────────
  useEffect(() => {
    if (!editingLocation || subAmenitiesSeededRef.current || subAmenities.length === 0) return
    const rawIds: string[] = (editingLocation.subAmenities ?? []).map((a: any) =>
      typeof a === "object" ? String(a._id) : String(a)
    )
    const resolved = rawIds
      .map((id) => { const a = subAmenities.find((x) => x._id === id); return a ? { _id: a._id, name: a.name } : null })
      .filter(Boolean) as SelectOption[]
    if (resolved.length > 0) {
      setSelectedSubAmenities(resolved)
      subAmenitiesSeededRef.current = true
    }
  }, [subAmenities, editingLocation])

  // ── Handlers ──────────────────────────────────────────────────
  const handleInputChange = (field: keyof LocationFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setLocalError(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    const payload: LocationFormData = {
      ...formData,
      facilities:    selectedFacilities.map((f) => f._id),
      amenities:     selectedAmenities.map((a) => a._id),
      subFacilities: selectedSubFacilities.map((f) => f._id),
      subAmenities:  selectedSubAmenities.map((a) => a._id),
    }
    try {
      if (isEditMode && onUpdate && editingLocation?._id) {
        await onUpdate(editingLocation._id, payload)
      } else {
        await onSubmit(payload)
      }
      onClose()
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to save location")
    }
  }

  const handleReset = () => {
    setFormData(editingLocation ? locationToFormData(editingLocation) : emptyFormData)
    setSelectedFacilities(
      editingLocation
        ? (editingLocation.facilities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
        : []
    )
    setSelectedAmenities(
      editingLocation
        ? (editingLocation.amenities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
        : []
    )
    setSelectedSubFacilities(
      editingLocation
        ? (editingLocation.subFacilities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
        : []
    )
    setSelectedSubAmenities(
      editingLocation
        ? (editingLocation.subAmenities ?? []).map(toSelectOption).filter(Boolean) as SelectOption[]
        : []
    )
    setLocalError(null)
  }

  const displayError = localError || externalError

  return (
    <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(90vh-140px)]">

      {/* Error Alert */}
      {displayError && (
        <div className="flex items-start gap-3 px-6 py-3 bg-red-50 border-b border-red-200">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Error</p>
            <p className="text-sm text-red-700">{displayError}</p>
          </div>
        </div>
      )}

      <div className="p-6 space-y-8">

        {/* ── Development Details ───────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <Building className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Development Details</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            <div className="space-y-2">
              <Label htmlFor="country">Select Country</Label>
              <Select value={formData.country} onValueChange={(v) => handleInputChange("country", v)}>
                <SelectTrigger id="country" className="bg-white">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">Select City</Label>
              <Select value={formData.city} onValueChange={(v) => handleInputChange("city", v)}>
                <SelectTrigger id="city" className="bg-white">
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="roadLocation">Road Location</Label>
              <Input
                id="roadLocation"
                placeholder="Enter road location"
                value={formData.roadLocation}
                onChange={(e) => handleInputChange("roadLocation", e.target.value)}
                className="bg-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="developmentEnglishName">Development Name (English)</Label>
              <Input
                id="developmentEnglishName"
                placeholder="Enter development name"
                value={formData.developmentEnglishName}
                onChange={(e) => handleInputChange("developmentEnglishName", e.target.value)}
                className="bg-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="developmentArabicName">Development Name (Arabic)</Label>
              <Input
                id="developmentArabicName"
                placeholder="أدخل اسم التطوير"
                dir="rtl"
                value={formData.developmentArabicName}
                onChange={(e) => handleInputChange("developmentArabicName", e.target.value)}
                className="bg-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="locationQuality">Location Quality</Label>
              <Select value={formData.locationQuality} onValueChange={(v) => handleInputChange("locationQuality", v)}>
                <SelectTrigger id="locationQuality" className="bg-white">
                  <SelectValue placeholder="Select grade" />
                </SelectTrigger>
                <SelectContent>
                  {qualityGrades.map((g) => <SelectItem key={g} value={g}>Grade {g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2 lg:col-span-1">
              <Label htmlFor="subDevelopment">Sub Development</Label>
              <Input
                id="subDevelopment"
                placeholder="Enter sub development"
                value={formData.subDevelopment}
                onChange={(e) => handleInputChange("subDevelopment", e.target.value)}
                className="bg-white"
              />
            </div>

          </div>
        </section>

        {/* ── Facilities & Amenities ───────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-violet-500/10">
              <Layers className="h-5 w-5 text-violet-600" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Facilities &amp; Amenities</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* Facilities */}
            <div className="space-y-2">
              <Label>Facilities</Label>
              <MultiSelect
                label="Facilities"
                options={facilities}
                selected={selectedFacilities}
                onChange={setSelectedFacilities}
                onSearch={handleFacilitySearch}
                loading={facilitiesLoading}
                placeholder="Search facilities..."
              />
              <p className="text-xs text-muted-foreground">
                {selectedFacilities.length} facilit{selectedFacilities.length === 1 ? "y" : "ies"} selected
              </p>
            </div>

            {/* Amenities */}
            <div className="space-y-2">
              <Label>Amenities</Label>
              <MultiSelect
                label="Amenities"
                options={amenities}
                selected={selectedAmenities}
                onChange={setSelectedAmenities}
                onSearch={handleAmenitySearch}
                loading={amenitiesLoading}
                placeholder="Search amenities..."
              />
              <p className="text-xs text-muted-foreground">
                {selectedAmenities.length} amenit{selectedAmenities.length === 1 ? "y" : "ies"} selected
              </p>
            </div>

            {/* Sub Facilities */}
            <div className="space-y-2">
              <Label>Sub Facilities</Label>
              <MultiSelect
                label="Sub Facilities"
                options={subFacilities}
                selected={selectedSubFacilities}
                onChange={setSelectedSubFacilities}
                onSearch={handleSubFacilitySearch}
                loading={subFacilitiesLoading}
                placeholder="Search sub facilities..."
              />
              <p className="text-xs text-muted-foreground">
                {selectedSubFacilities.length} sub facilit{selectedSubFacilities.length === 1 ? "y" : "ies"} selected
              </p>
            </div>

            {/* Sub Amenities */}
            <div className="space-y-2">
              <Label>Sub Amenities</Label>
              <MultiSelect
                label="Sub Amenities"
                options={subAmenities}
                selected={selectedSubAmenities}
                onChange={setSelectedSubAmenities}
                onSearch={handleSubAmenitySearch}
                loading={subAmenitiesLoading}
                placeholder="Search sub amenities..."
              />
              <p className="text-xs text-muted-foreground">
                {selectedSubAmenities.length} sub amenit{selectedSubAmenities.length === 1 ? "y" : "ies"} selected
              </p>
            </div>

          </div>
        </section>

        {/* ── Development Size ─────────────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <Ruler className="h-5 w-5 text-blue-600" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Development Size</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                { id: "buaAreaSqft",       label: "BUA Area (Sqft)"        },
                { id: "facilityAreaSqft",  label: "Facility Area (Sqft)"   },
                { id: "amenitiesAreaSqft", label: "Amenities Area (Sqft)"  },
                { id: "totalLandSizeSqft", label: "Total Land Size (Sqft)" },
              ] as { id: keyof LocationFormData; label: string }[]
            ).map(({ id, label }) => (
              <div key={id} className="space-y-2">
                <Label htmlFor={id}>{label}</Label>
                <Input
                  id={id}
                  type="number"
                  placeholder="0"
                  value={formData[id] as string}
                  onChange={(e) => handleInputChange(id, e.target.value)}
                  className="bg-white"
                />
              </div>
            ))}
          </div>
        </section>

        {/* ── Development Cost ─────────────────────────────────────── */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-green-500/10">
              <DollarSign className="h-5 w-5 text-green-600" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Development Cost (AED)</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(
              [
                { id: "costLandAed",           label: "Cost Land (AED)"           },
                { id: "costInfrastructureAed",  label: "Cost Infrastructure (AED)" },
                { id: "costOtherAed",           label: "Cost Other (AED)"          },
                { id: "costTotalAed",           label: "Cost Total (AED)"          },
                { id: "costTotalPerSqftAed",    label: "Cost Total per Sqft (AED)" },
              ] as { id: keyof LocationFormData; label: string }[]
            ).map(({ id, label }) => (
              <div key={id} className="space-y-2">
                <Label htmlFor={id}>{label}</Label>
                <Input
                  id={id}
                  type="number"
                  placeholder="0"
                  value={formData[id] as string}
                  onChange={(e) => handleInputChange(id, e.target.value)}
                  className="bg-white"
                />
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* Footer */}
      <div className="sticky bottom-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
        <Button type="button" variant="outline" onClick={handleReset} disabled={isLoading}>
          Reset
        </Button>
        <Button type="button" variant="ghost" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          className={isEditMode ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}
        >
          {isLoading ? (
            <><Spinner className="h-4 w-4 mr-2" />{isEditMode ? "Saving..." : "Adding..."}</>
          ) : (
            isEditMode ? "Save Changes" : "Add Location"
          )}
        </Button>
      </div>
    </form>
  )
}

// ─────────────────────────────────────────────────────────────
// AddLocationModal — outer shell (chrome only).
// ─────────────────────────────────────────────────────────────
export function AddLocationModal({
  isOpen,
  onClose,
  onSubmit,
  onUpdate,
  isLoading = false,
  error = null,
  editingLocation = null,
}: AddLocationModalProps) {
  if (!isOpen) return null

  const isEditMode = Boolean(editingLocation)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-4xl mx-4 max-h-[90vh] bg-white rounded-xl shadow-2xl border border-border overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            {isEditMode && (
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Pencil className="h-4 w-4 text-blue-600" />
              </div>
            )}
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                {isEditMode ? "Edit Location" : "Add Master Location"}
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {isEditMode
                  ? `Editing: ${editingLocation?.developmentEnglishName ?? ""}`
                  : "Fill in the details to create a new master location"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="p-2 rounded-lg hover:bg-accent transition-colors disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <ModalForm
          key={editingLocation?._id ?? "new"}
          editingLocation={editingLocation}
          onSubmit={onSubmit}
          onUpdate={onUpdate}
          onClose={onClose}
          isLoading={isLoading}
          externalError={error}
        />

      </div>
    </div>
  )
}