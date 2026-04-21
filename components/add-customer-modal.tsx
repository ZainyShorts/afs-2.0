// src/components/add-customer-modal.tsx
"use client"

import { useState, useEffect } from "react"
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
import {
  X,
  User,
  Briefcase,
  Phone,
  AlertCircle,
  Package,
  Pencil,
  UserPlus,
} from "lucide-react"
import type { ContactFormData } from "@/hooks/useContacts"
import {
  MARKET,
  PRODUCT_FOCUS,
  type ProductFocus,
} from "@/lib/enums"

// ─── Types ─────────────────────────────────────────────────────
export type ModalMode = "add" | "edit"

/** Shape returned by your category APIs */
export interface CategoryOption {
  _id: string
  name: string
}

interface AddCustomerModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: ContactFormData) => Promise<void>
  isLoading?: boolean
  error?: string | null
  initialData?: ContactFormData | null
  mode?: ModalMode
}

// ─── Empty form state ──────────────────────────────────────────
const EMPTY_FORM: ContactFormData = {
  customerSegment: null as any,          // { _id, name } | null
  customerMasterCategory: null as any,   // { _id, name } | null
  customerSubCategory: null as any,      // { _id, name } | null
  companyName: "",
  contactName: "",
  designation: "",
  decisionLevel: "",
  market: "" as any,
  productFocus: [],
  notes: "",
  email: "",
  mobile: "",
  tel: "",
  whatsApp: "",
  website: "",
  officeAddress: "",
}

// ─── Section header ─────────────────────────────────────────────
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="p-2 rounded-lg bg-primary/10">{icon}</div>
      <h3 className="text-lg font-medium text-foreground">{title}</h3>
    </div>
  )
}

// ─── Component ──────────────────────────────────────────────────
export function AddCustomerModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  error = null,
  initialData = null,
  mode = "add",
}: AddCustomerModalProps) {
  const [form, setForm] = useState<ContactFormData>(
    () => (initialData ? { ...EMPTY_FORM, ...initialData } : EMPTY_FORM)
  )
  const [localError, setLocalError] = useState<string | null>(null)

  // ── Segment fetch state ────────────────────────────────────────
  const [segments, setSegments]               = useState<CategoryOption[]>([])
  const [loadingSegments, setLoadingSegments] = useState(false)

  // ── Category fetch state ───────────────────────────────────────
  const [masterCategories, setMasterCategories] = useState<CategoryOption[]>([])
  const [subCategories, setSubCategories]       = useState<CategoryOption[]>([])
  const [loadingMasters, setLoadingMasters]     = useState(false)
  const [loadingSubs, setLoadingSubs]           = useState(false)

  // Resolve _id strings for controlled selects
  const segmentValue   = (form.customerSegment as any)?._id ?? ""
  const masterCatValue = (form.customerMasterCategory as any)?._id ?? ""
  const subCatValue    = (form.customerSubCategory as any)?._id ?? ""

  // Fetch segments when modal opens
  useEffect(() => {
    if (!isOpen) return

    let cancelled = false
    setLoadingSegments(true)
    setSegments([])

    fetch("/api/customer-segments")
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return
        setSegments(Array.isArray(res) ? res : [])
      })
      .catch((err) => { if (!cancelled) console.error("Failed to load segments:", err) })
      .finally(() => { if (!cancelled) setLoadingSegments(false) })

    return () => { cancelled = true }
  }, [isOpen])

  // Fetch master categories when segment _id changes
  useEffect(() => {
    if (!isOpen) return
    const segmentId = (form.customerSegment as any)?._id
    if (!segmentId) { setMasterCategories([]); return }

    let cancelled = false
    setLoadingMasters(true)
    setMasterCategories([])

    fetch(`/api/customer-master-categories?parentId=${encodeURIComponent(segmentId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return
        const d = res as Record<string, unknown>
        const arr: CategoryOption[] = d.success
          ? (d.data as CategoryOption[] ?? [])
          : Array.isArray(res) ? res : []
        setMasterCategories(arr)
      })
      .catch((err) => { if (!cancelled) console.error("Failed to load master categories:", err) })
      .finally(() => { if (!cancelled) setLoadingMasters(false) })

    return () => { cancelled = true }
  }, [isOpen, (form.customerSegment as any)?._id])

  // Fetch sub categories when master category _id changes
  useEffect(() => {
    if (!isOpen) return
    const masterId = (form.customerMasterCategory as any)?._id
    if (!masterId) { setSubCategories([]); return }

    let cancelled = false
    setLoadingSubs(true)
    setSubCategories([])

    fetch(`/api/customer-sub-categories?parentId=${encodeURIComponent(masterId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return
        const d = res as Record<string, unknown>
        const arr: CategoryOption[] = d.success
          ? (d.data as CategoryOption[] ?? [])
          : Array.isArray(res) ? res : []
        setSubCategories(arr)
      })
      .catch((err) => { if (!cancelled) console.error("Failed to load sub categories:", err) })
      .finally(() => { if (!cancelled) setLoadingSubs(false) })

    return () => { cancelled = true }
  }, [isOpen, (form.customerMasterCategory as any)?._id])

  // Sync form when modal opens / initialData changes
  useEffect(() => {
    if (isOpen) {
      setForm(initialData ? { ...EMPTY_FORM, ...initialData } : EMPTY_FORM)
      setLocalError(null)
    }
  }, [isOpen, initialData])

  if (!isOpen) return null

  // ── Helpers ───────────────────────────────────────────────────
  const set = <K extends keyof ContactFormData>(field: K, value: ContactFormData[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setLocalError(null)
  }

  /** Store the full { _id, name } object for segment; cascade clear master & sub */
  const setSegment = (id: string) => {
    const found = segments.find((s) => s._id === id) ?? null
    setForm((prev) => ({
      ...prev,
      customerSegment: found as any,
      customerMasterCategory: null as any,
      customerSubCategory: null as any,
    }))
    setLocalError(null)
  }

  /** Store the full { _id, name } object for master category; cascade clear sub */
  const setMasterCategory = (id: string) => {
    const found = masterCategories.find((c) => c._id === id) ?? null
    setForm((prev) => ({
      ...prev,
      customerMasterCategory: found as any,
      customerSubCategory: null as any,
    }))
    setLocalError(null)
  }

  /** Store the full { _id, name } object for sub category */
  const setSubCategory = (id: string) => {
    const found = subCategories.find((c) => c._id === id) ?? null
    set("customerSubCategory", found as any)
  }

  const toggleProductFocus = (pf: ProductFocus) => {
    setForm((prev) => {
      const current = prev.productFocus as ProductFocus[]
      return {
        ...prev,
        productFocus: current.includes(pf)
          ? current.filter((x) => x !== pf)
          : [...current, pf],
      }
    })
  }

  const handleReset = () => {
    setForm(initialData ? { ...EMPTY_FORM, ...initialData } : EMPTY_FORM)
    setLocalError(null)
  }

  const handleClose = () => { onClose() }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLocalError(null)

    if (!form.customerSegment) {
      setLocalError("Customer Segment is required.")
      return
    }
    if (!form.customerMasterCategory) {
      setLocalError("Master Category is required.")
      return
    }
    if (!form.customerSubCategory) {
      setLocalError("Sub Category is required.")
      return
    }
    if (!form.companyName.trim()) {
      setLocalError("Company Name is required.")
      return
    }
    if (!form.contactName.trim()) {
      setLocalError("Contact Name is required.")
      return
    }

    try {
      await onSubmit(form)
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to save contact")
    }
  }

  const displayError = error || localError
  const isEditMode   = mode === "edit"
  const title        = isEditMode ? "Edit Contact" : "Add Contact"
  const subtitle     = isEditMode ? "Update the contact's details below" : "Fill in the details to create a new contact"
  const submitLabel  = isEditMode ? "Save Changes" : "Add Contact"
  const submittingLabel = isEditMode ? "Saving..." : "Adding..."

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={isLoading ? undefined : handleClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-4xl mx-4 max-h-[90vh] bg-white rounded-xl shadow-2xl border border-border overflow-hidden">

        {/* ── Header ─────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isEditMode ? "bg-amber-100" : "bg-primary/10"}`}>
              {isEditMode
                ? <Pencil className="h-5 w-5 text-amber-600" />
                : <UserPlus className="h-5 w-5 text-primary" />}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">{title}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="p-2 rounded-lg hover:bg-accent transition-colors disabled:opacity-50"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* ── Error banner ────────────────────────────────────── */}
        {displayError && (
          <div className="flex items-start gap-3 px-6 py-3 bg-red-50 border-b border-red-200">
            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-900">Error</p>
              <p className="text-sm text-red-700">{displayError}</p>
            </div>
          </div>
        )}

        {/* ── Body ────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="p-6 space-y-8">

            {/* ── Customer Type ───────────────────────────────── */}
            <section>
              <SectionHeader
                icon={<User className="h-5 w-5 text-primary" />}
                title="Customer Type"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                {/* Customer Segment — fetched from API, stored as { _id, name } */}
                <div className="space-y-2">
                  <Label>Customer Segment <span className="text-red-500">*</span></Label>
                  <Select
                    value={segmentValue}
                    onValueChange={setSegment}
                    disabled={loadingSegments}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder={
                        loadingSegments        ? "Loading…"
                        : segments.length === 0 ? "No segments found"
                        : "Select segment"
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {segments.map((s) => (
                        <SelectItem key={s._id} value={s._id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Master Category — stored as { _id, name } */}
                <div className="space-y-2">
                  <Label>Master Category <span className="text-red-500">*</span></Label>
                  <Select
                    value={masterCatValue}
                    onValueChange={setMasterCategory}
                    disabled={!segmentValue || loadingMasters}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder={
                        !segmentValue              ? "Select segment first"
                        : loadingMasters           ? "Loading…"
                        : masterCategories.length === 0 ? "No categories found"
                        : "Select category"
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {masterCategories.map((c) => (
                        <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Sub Category — stored as { _id, name } */}
                <div className="space-y-2">
                  <Label>Sub Category <span className="text-red-500">*</span></Label>
                  <Select
                    value={subCatValue}
                    onValueChange={setSubCategory}
                    disabled={!masterCatValue || loadingSubs}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder={
                        !masterCatValue              ? "Select master category first"
                        : loadingSubs                ? "Loading…"
                        : subCategories.length === 0 ? "No sub categories found"
                        : "Select sub category"
                      } />
                    </SelectTrigger>
                    <SelectContent>
                      {subCategories.map((c) => (
                        <SelectItem key={c._id} value={c._id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

              </div>
            </section>

            {/* ── Customer Profile ────────────────────────────── */}
            <section>
              <SectionHeader
                icon={<Briefcase className="h-5 w-5 text-blue-600" />}
                title="Customer Profile"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="companyName"
                    placeholder="Enter company name"
                    value={form.companyName}
                    onChange={(e) => set("companyName", e.target.value)}
                    className="bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Name <span className="text-red-500">*</span></Label>
                  <Input
                    id="contactName"
                    placeholder="Enter contact name"
                    value={form.contactName}
                    onChange={(e) => set("contactName", e.target.value)}
                    className="bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation</Label>
                  <Input
                    id="designation"
                    placeholder="e.g. Senior Architect"
                    value={form.designation}
                    onChange={(e) => set("designation", e.target.value)}
                    className="bg-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="decisionLevel">Decision Level</Label>
                  <Input
                    id="decisionLevel"
                    placeholder="e.g. C-Level, Manager"
                    value={form.decisionLevel}
                    onChange={(e) => set("decisionLevel", e.target.value)}
                    className="bg-white"
                  />
                </div>
              </div>
            </section>

            {/* ── Product Profile ──────────────────────────────── */}
            <section>
              <SectionHeader
                icon={<Package className="h-5 w-5 text-violet-600" />}
                title="Product Profile"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Market</Label>
                  <Select
                    value={form.market}
                    onValueChange={(v) => set("market", v as any)}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Select market" />
                    </SelectTrigger>
                    <SelectContent>
                      {MARKET.map((m) => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Input
                    id="notes"
                    placeholder="Any additional notes"
                    value={form.notes}
                    onChange={(e) => set("notes", e.target.value)}
                    className="bg-white"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label>Product Focus</Label>
                  <div className="flex flex-wrap gap-2 p-3 border rounded-md bg-white min-h-[44px]">
                    {PRODUCT_FOCUS.map((pf) => {
                      const selected = (form.productFocus as ProductFocus[]).includes(pf)
                      return (
                        <button
                          key={pf}
                          type="button"
                          onClick={() => toggleProductFocus(pf)}
                          className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                            selected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted text-muted-foreground border-border hover:border-primary/50"
                          }`}
                        >
                          {pf}
                        </button>
                      )
                    })}
                  </div>
                  {(form.productFocus as ProductFocus[]).length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Selected: {(form.productFocus as ProductFocus[]).join(", ")}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* ── Contact Details ──────────────────────────────── */}
            <section>
              <SectionHeader
                icon={<Phone className="h-5 w-5 text-green-600" />}
                title="Customer Contact Details"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">E-Mail</Label>
                  <Input id="email" type="email" placeholder="email@company.com"
                    value={form.email} onChange={(e) => set("email", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mobile">Mobile</Label>
                  <Input id="mobile" placeholder="+971 50 000 0000"
                    value={form.mobile} onChange={(e) => set("mobile", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tel">Tel</Label>
                  <Input id="tel" placeholder="+971 4 000 0000"
                    value={form.tel} onChange={(e) => set("tel", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsApp">WhatsApp</Label>
                  <Input id="whatsApp" placeholder="+971 50 000 0000"
                    value={form.whatsApp} onChange={(e) => set("whatsApp", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Web Site</Label>
                  <Input id="website" placeholder="https://company.com"
                    value={form.website} onChange={(e) => set("website", e.target.value)} className="bg-white" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="officeAddress">Office Address</Label>
                  <Input id="officeAddress" placeholder="Unit, Building, Street, City"
                    value={form.officeAddress} onChange={(e) => set("officeAddress", e.target.value)} className="bg-white" />
                </div>
              </div>
            </section>

          </div>

          {/* ── Footer ──────────────────────────────────────────── */}
          <div className="sticky bottom-0 flex items-center justify-between gap-3 px-6 py-4 border-t border-border bg-muted/30">
            <Button type="button" variant="outline" onClick={handleReset} disabled={isLoading} size="sm">
              {isEditMode ? "Reset Changes" : "Clear Form"}
            </Button>
            <div className="flex items-center gap-3">
              <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className={isEditMode ? "bg-amber-600 hover:bg-amber-700 text-white" : ""}
              >
                {isLoading ? (
                  <><Spinner className="h-4 w-4 mr-2" />{submittingLabel}</>
                ) : (
                  <>
                    {isEditMode
                      ? <Pencil className="h-4 w-4 mr-2" />
                      : <UserPlus className="h-4 w-4 mr-2" />}
                    {submitLabel}
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}