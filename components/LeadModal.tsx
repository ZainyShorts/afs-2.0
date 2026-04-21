"use client"

import { useState, useEffect, useRef } from "react"
import {
  X, Loader2, Search, Check, ArrowRight, ArrowLeft,
  ChevronDown, User, Building2, MapPin, Banknote, ClipboardList,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

// ─── Types ────────────────────────────────────────────────────────
export interface OptionItem    { _id: string; name: string }
export interface MarketingSource extends OptionItem { marketingMethodId: string }
export interface UserItem      { _id: string; firstName: string; lastName: string; email?: string }
export interface LeadStatus    { _id: string; name: string; isDefault?: boolean }
export interface LocationItem  { _id: string; developmentEnglishName: string; city?: string; country?: string }
export interface ProjectItem   { _id: string; projectName: string; masterLocation?: string }
export interface BedroomItem   { _id: string; label: string; count: number }

export interface PropertyAssetClass {
  _id: string
  name: string
}
export interface PropertyMasterCategory {
  _id: string
  name: string
  assetClassId: string
  assetClassName?: string   // returned by API — used for name-based cascade filtering
}
export interface PropertySubCategory {
  _id: string
  name: string
  masterCategoryId: string
  assetClassId: string
  masterCategoryName?: string  // returned by API — used for name-based cascade filtering
  assetClassName?: string
}

interface Customer {
  _id: string; contactName: string; tel?: string; mobile?: string; email?: string
  customerSegment?: string
  customerMasterCategory?: OptionItem | string
  customerSubCategory?: OptionItem | string
}

export interface LeadFormData {
  leadDate: string;             leadDueDate: string
  marketingMethodId: string;    marketingSourceId: string
  assignedTo: string;           leadStatusId: string;          internalRemarks: string
  customerId: string;           customerName: string;          customerTel: string
  customerMob: string;          customerEmail: string
  customerSegment: string;      customerMasterCategory: string; customerSubCategory: string
  paymentMethod: string;        budgetFrom: string;            budgetTo: string
  // Stored as name strings — exactly what the DB model expects
  propertyAssetClass: string;   propertyMasterCategory: string; propertySubCategory: string
  masterLocation: string;       project: string;               noOfBedroom: string
  requirementDetails: string
}

export const EMPTY_FORM: LeadFormData = {
  leadDate: new Date().toISOString().split("T")[0], leadDueDate: "",
  marketingMethodId: "", marketingSourceId: "",
  assignedTo: "", leadStatusId: "", internalRemarks: "",
  customerId: "", customerName: "", customerTel: "", customerMob: "", customerEmail: "",
  customerSegment: "", customerMasterCategory: "", customerSubCategory: "",
  paymentMethod: "", budgetFrom: "", budgetTo: "",
  propertyAssetClass: "", propertyMasterCategory: "", propertySubCategory: "",
  masterLocation: "", project: "", noOfBedroom: "", requirementDetails: "",
}

const PAYMENT_METHODS = ["Cash", "Mortgage", "Bank Transfer", "Cheque", "Crypto"]

export function userName(u: UserItem) { return `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() }

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res  = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? "Something went wrong.")
  return (json.data ?? json) as T
}

// ─── Step config ──────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Lead Info",    Icon: ClipboardList },
  { id: 2, label: "Customer",     Icon: User          },
  { id: 3, label: "Budget",       Icon: Banknote      },
  { id: 4, label: "Property",     Icon: Building2     },
  { id: 5, label: "Requirements", Icon: MapPin        },
]

// ─── Field atoms ──────────────────────────────────────────────────
function Label({ text, required }: { text: string; required?: boolean }) {
  return (
    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
      {text}{required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
  )
}

function SelectField({
  label, value, onChange, options, placeholder, disabled, required,
}: {
  label: string; value: string; onChange: (v: string) => void
  options: { value: string; label: string }[]
  placeholder?: string; disabled?: boolean; required?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label text={label} required={required} />
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 pr-9 text-sm appearance-none
            focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400
            disabled:opacity-40 disabled:cursor-not-allowed transition-all text-slate-800"
        >
          <option value="">{placeholder ?? `Select ${label}`}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
      </div>
    </div>
  )
}

function TextField({
  label, value, onChange, placeholder, type = "text", disabled, required, readOnly,
}: {
  label: string; value: string; onChange?: (v: string) => void
  placeholder?: string; type?: string; disabled?: boolean; required?: boolean; readOnly?: boolean
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label text={label} required={required} />
      <Input
        type={type} value={value}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        placeholder={placeholder ?? label}
        disabled={disabled} readOnly={readOnly}
        className={`h-10 text-sm border-slate-200 focus:ring-blue-400/30 focus:border-blue-400 transition-all
          ${readOnly ? "bg-slate-50 text-slate-400 cursor-default" : "bg-white text-slate-800"}`}
      />
    </div>
  )
}

// ─── Customer Combobox ────────────────────────────────────────────
function CustomerCombobox({ value, onSelect, onClear }: {
  value: string; onSelect: (c: Customer) => void; onClear: () => void
}) {
  const [query,    setQuery]    = useState("")
  const [open,     setOpen]     = useState(false)
  const [results,  setResults]  = useState<Customer[]>([])
  const [defaults, setDefaults] = useState<Customer[]>([])
  const [loading,  setLoading]  = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch("/api/contacts?limit=30").then((r) => r.json()).then((j) => setDefaults(j.data ?? [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!query) { setResults([]); return }
    const t = setTimeout(() => {
      setLoading(true)
      fetch(`/api/contacts?search=${encodeURIComponent(query)}&limit=20`)
        .then((r) => r.json()).then((j) => setResults(j.data ?? []))
        .catch(() => setResults([])).finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [query])

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener("mousedown", h)
    return () => document.removeEventListener("mousedown", h)
  }, [])

  const displayed = query ? results : defaults

  return (
    <div className="flex flex-col gap-1.5 col-span-2" ref={ref}>
      <Label text="Search & Link Customer" />
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
        <Input
          value={value || query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          placeholder="Search by name, email, mobile…"
          className="h-10 text-sm pl-9 pr-9 border-slate-200 bg-white"
        />
        {(value || query) && (
          <button type="button" onClick={() => { setQuery(""); setOpen(false); onClear() }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        {open && (
          <div className="absolute z-50 top-full mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-52 overflow-y-auto">
            {!query && defaults.length > 0 && (
              <div className="px-3 py-1.5 border-b border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent customers</p>
              </div>
            )}
            {loading && (
              <div className="flex items-center gap-2 px-3 py-2.5 text-sm text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching…
              </div>
            )}
            {!loading && displayed.length === 0 && query && (
              <p className="px-3 py-2.5 text-sm text-slate-400">No customers found.</p>
            )}
            {!loading && displayed.map((c) => (
              <button key={c._id} type="button"
                className="w-full text-left px-3 py-2.5 text-sm hover:bg-blue-50 flex flex-col gap-0.5 transition-colors"
                onClick={() => { onSelect(c); setOpen(false); setQuery("") }}>
                <span className="font-semibold text-slate-800">{c.contactName}</span>
                <span className="text-xs text-slate-400">{c.email} · {c.mobile}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────
export interface LeadModalProps {
  open: boolean; editId: string | null
  onClose: () => void; onSaved: () => void
  methods: OptionItem[]; sources: MarketingSource[]; users: UserItem[]
  statuses: LeadStatus[]; locations: LocationItem[]; projects: ProjectItem[]
  propertyAssetClasses: PropertyAssetClass[]
  propertyMasterCategories: PropertyMasterCategory[]
  propertySubCategories: PropertySubCategory[]
}

// ─── LeadModal ────────────────────────────────────────────────────
export function LeadModal({
  open, editId, onClose, onSaved,
  methods, sources, users, statuses, locations, projects,
  propertyAssetClasses, propertyMasterCategories, propertySubCategories,
}: LeadModalProps) {
  const [step,     setStep]     = useState(1)
  const [form,     setForm]     = useState<LeadFormData>(EMPTY_FORM)
  const [saving,   setSaving]   = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [bedrooms, setBedrooms] = useState<BedroomItem[]>([])

  // ── Fetch bedrooms from API ────────────────────────────────────
  useEffect(() => {
    fetch("/api/bedrooms")
      .then((r) => r.json())
      .then((j) => setBedrooms(j.data ?? j))
      .catch(() => {})
  }, [])

  // ── Cascade filtering — all name-based, no ID lookups needed ──
  const filteredSources = sources.filter(
    (s) => !form.marketingMethodId || s.marketingMethodId === form.marketingMethodId,
  )
  const filteredProjects = projects.filter(
    (p) => !form.masterLocation || p.masterLocation === form.masterLocation,
  )
  // Filter master categories whose assetClassName matches the selected asset class name
  const filteredMasterCategories = propertyMasterCategories.filter(
    (m) => !form.propertyAssetClass || m.assetClassName === form.propertyAssetClass,
  )
  // Filter sub categories whose masterCategoryName matches the selected master category name
  const filteredSubCategories = propertySubCategories.filter(
    (s) => !form.propertyMasterCategory || s.masterCategoryName === form.propertyMasterCategory,
  )

  // ── Reset / load ───────────────────────────────────────────────
  useEffect(() => {
    if (!open) { setTimeout(() => setStep(1), 300); return }
    if (!editId) {
      setForm({ ...EMPTY_FORM, leadDate: new Date().toISOString().split("T")[0] })
      setStep(1)
      return
    }

    setLoading(true)
    fetch(`/api/leads/${editId}`)
      .then((r) => r.json())
      .then((res) => {
        const lead = res?.data ?? res
        setForm({
          leadDate:               lead.leadDate     ? lead.leadDate.split("T")[0]    : "",
          leadDueDate:            lead.leadDueDate  ? lead.leadDueDate.split("T")[0] : "",
          marketingMethodId:      lead.marketingMethod?._id  ?? "",
          marketingSourceId:      lead.marketingSource?._id  ?? "",
          assignedTo:             lead.assignedToUser?._id   ?? "",
          leadStatusId:           lead.leadStatus?._id       ?? "",
          internalRemarks:        lead.internalRemarks       ?? "",
          customerId:             lead.customerId             ?? "",
          customerName:           lead.customerName          ?? "",
          customerTel:            lead.customerTel            ?? "",
          customerMob:            lead.customerMob            ?? "",
          customerEmail:          lead.customerEmail          ?? "",
          customerSegment:        lead.customerSegment        ?? "",
          customerMasterCategory: lead.customerMasterCategory ?? "",
          customerSubCategory:    lead.customerSubCategory    ?? "",
          paymentMethod:          lead.paymentMethod          ?? "",
          budgetFrom:             lead.budgetFrom?.toString() ?? "",
          budgetTo:               lead.budgetTo?.toString()   ?? "",
          // DB stores plain name strings — load them directly, no ID lookup needed
          propertyAssetClass:     lead.propertyAssetClass     ?? "",
          propertyMasterCategory: lead.propertyMasterCategory ?? "",
          propertySubCategory:    lead.propertySubCategory    ?? "",
          masterLocation:         lead.masterLocation         ?? "",
          project:                lead.project                ?? "",
          noOfBedroom:            lead.noOfBedroom            ?? "",
          requirementDetails:     lead.requirementDetails     ?? "",
        })
        setStep(1)
      })
      .catch(() => toast.error("Failed to load lead."))
      .finally(() => setLoading(false))
  }, [editId, open])

  const set = (key: keyof LeadFormData) => (v: string) => setForm((p) => ({ ...p, [key]: v }))

  const handleCustomerSelect = (c: Customer) => {
    setForm((p) => ({
      ...p,
      customerId:             c._id,
      customerName:           c.contactName ?? "",
      customerTel:            c.tel         ?? "",
      customerMob:            c.mobile      ?? "",
      customerEmail:          c.email       ?? "",
      customerSegment:        c.customerSegment ?? "",
      customerMasterCategory: typeof c.customerMasterCategory === "object"
        ? (c.customerMasterCategory as OptionItem)?.name ?? "" : c.customerMasterCategory ?? "",
      customerSubCategory: typeof c.customerSubCategory === "object"
        ? (c.customerSubCategory as OptionItem)?.name ?? "" : c.customerSubCategory ?? "",
    }))
  }

  const validateStep1 = () => {
    if (!form.leadDate)           { toast.error("Lead date is required.");        return false }
    if (!form.marketingMethodId)  { toast.error("Marketing method is required."); return false }
    if (!form.marketingSourceId)  { toast.error("Marketing source is required."); return false }
    if (!form.assignedTo)         { toast.error("Please assign to a user.");      return false }
    if (!form.leadStatusId)       { toast.error("Lead status is required.");      return false }
    return true
  }

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return
    setStep((s) => Math.min(STEPS.length, s + 1))
  }
  const handleBack = () => setStep((s) => Math.max(1, s - 1))

  const handleSubmit = async () => {
    setSaving(true)
    try {
      // form.propertyAssetClass / propertyMasterCategory / propertySubCategory are already
      // name strings — exactly what the API + DB model expects. No conversion required.
      const payload = {
        ...form,
        budgetFrom:  form.budgetFrom  ? Number(form.budgetFrom)  : null,
        budgetTo:    form.budgetTo    ? Number(form.budgetTo)     : null,
        leadDueDate: form.leadDueDate || null,
        customerId:  form.customerId  || null,
      }

      const url    = editId ? `/api/leads/${editId}` : "/api/leads"
      const method = editId ? "PATCH" : "POST"
      await apiFetch(url, { method, body: JSON.stringify(payload) })
      toast.success(editId ? "Lead updated." : "Lead created.")
      onSaved()
      onClose()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save lead.")
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  const assignedUser = users.find((u) => u._id === form.assignedTo)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* ── Header ── */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-100">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{editId ? "Edit Lead" : "New Lead"}</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Step {step} of {STEPS.length} — <span className="text-slate-500 font-medium">{STEPS[step - 1].label}</span>
              </p>
            </div>
            <button type="button" onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors -mt-1 -mr-1">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center">
            {STEPS.map((s, i) => {
              const done = step > s.id; const active = step === s.id
              return (
                <div key={s.id} className="flex items-center flex-1 last:flex-none">
                  <button type="button" onClick={() => { if (done) setStep(s.id) }}
                    className={`flex flex-col items-center gap-1.5 ${done ? "cursor-pointer" : "cursor-default"}`}>
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 ${
                      done ? "bg-blue-600 text-white shadow shadow-blue-200"
                      : active ? "bg-blue-600 text-white shadow-md shadow-blue-200 ring-4 ring-blue-100"
                      : "bg-slate-100 text-slate-400"}`}>
                      {done ? <Check className="h-3.5 w-3.5" /> : <s.Icon className="h-3.5 w-3.5" />}
                    </div>
                    <span className={`text-[10px] font-bold hidden sm:block tracking-wide ${
                      active ? "text-blue-600" : done ? "text-slate-500" : "text-slate-300"}`}>{s.label}</span>
                  </button>
                  {i < STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-1.5 mb-5 rounded-full transition-colors duration-300 ${
                      step > s.id ? "bg-blue-500" : "bg-slate-100"}`} />
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="flex items-center justify-center h-52">
              <Loader2 className="h-7 w-7 animate-spin text-slate-200" />
            </div>
          ) : (
            <>
              {/* Step 1 — Lead Info */}
              {step === 1 && (
                <div className="grid grid-cols-2 gap-4">
                  <TextField label="Lead Date"     type="date" value={form.leadDate}    onChange={set("leadDate")}    required />
                  <TextField label="Lead Due Date" type="date" value={form.leadDueDate} onChange={set("leadDueDate")} />
                  <SelectField
                    label="Marketing Method" value={form.marketingMethodId} required
                    onChange={(v) => setForm((p) => ({ ...p, marketingMethodId: v, marketingSourceId: "" }))}
                    options={methods.map((m) => ({ value: m._id, label: m.name }))}
                  />
                  <SelectField
                    key={`source-${form.marketingMethodId}`}
                    label="Marketing Source" value={form.marketingSourceId} required
                    onChange={set("marketingSourceId")}
                    options={filteredSources.map((s) => ({ value: s._id, label: s.name }))}
                    disabled={!form.marketingMethodId}
                    placeholder={form.marketingMethodId ? "Select source" : "Select method first"}
                  />
                  <SelectField label="Assigned To" value={form.assignedTo} required onChange={set("assignedTo")}
                    options={users.map((u) => ({ value: u._id, label: userName(u) }))} />
                  <SelectField label="Lead Status" value={form.leadStatusId} required onChange={set("leadStatusId")}
                    options={statuses.map((s) => ({ value: s._id, label: s.name }))} />
                  <div className="col-span-2 flex flex-col gap-1.5">
                    <Label text="Internal Remarks" />
                    <textarea value={form.internalRemarks} onChange={(e) => set("internalRemarks")(e.target.value)}
                      rows={3} placeholder="Internal notes visible only to the team…"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm
                        focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400 resize-none transition-all" />
                  </div>
                </div>
              )}

              {/* Step 2 — Customer */}
              {step === 2 && (
                <div className="grid grid-cols-2 gap-4">
                  <CustomerCombobox value={form.customerName} onSelect={handleCustomerSelect}
                    onClear={() => setForm((p) => ({
                      ...p, customerId: "", customerName: "", customerTel: "", customerMob: "",
                      customerEmail: "", customerSegment: "", customerMasterCategory: "", customerSubCategory: "",
                    }))} />
                  {form.customerId && (
                    <div className="col-span-2 flex items-center gap-2.5 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2.5">
                      <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                        <Check className="h-3.5 w-3.5 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-emerald-700">Customer linked</p>
                        <p className="text-xs text-emerald-500">Fields below are auto-filled from the customer record</p>
                      </div>
                    </div>
                  )}
                  <TextField label="Customer Name"      value={form.customerName}  onChange={set("customerName")}  readOnly={!!form.customerId} placeholder="Full name" />
                  <TextField label="Telephone"          value={form.customerTel}   onChange={set("customerTel")}   readOnly={!!form.customerId} placeholder="Tel number" />
                  <TextField label="Mobile"             value={form.customerMob}   onChange={set("customerMob")}   readOnly={!!form.customerId} placeholder="Mobile number" />
                  <TextField label="Email" type="email" value={form.customerEmail} onChange={set("customerEmail")} readOnly={!!form.customerId} placeholder="Email address" />
                  <TextField label="Segment"         value={form.customerSegment}        onChange={set("customerSegment")}        readOnly={!!form.customerId} placeholder="e.g. Investor" />
                  <TextField label="Master Category" value={form.customerMasterCategory} onChange={set("customerMasterCategory")} readOnly={!!form.customerId} placeholder="Auto-filled" />
                  <TextField label="Sub Category"    value={form.customerSubCategory}    onChange={set("customerSubCategory")}    readOnly={!!form.customerId} placeholder="Auto-filled" />
                </div>
              )}

              {/* Step 3 — Budget */}
              {step === 3 && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <SelectField label="Payment Method" value={form.paymentMethod} onChange={set("paymentMethod")}
                      options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} placeholder="Select payment method" />
                  </div>
                  <TextField label="Budget From (AED)" value={form.budgetFrom} onChange={set("budgetFrom")} type="number" placeholder="e.g. 500000" />
                  <TextField label="Budget To (AED)"   value={form.budgetTo}   onChange={set("budgetTo")}   type="number" placeholder="e.g. 2000000" />
                  {(form.budgetFrom || form.budgetTo) && (
                    <div className="col-span-2 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl px-5 py-4">
                      <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Budget Range</p>
                      <p className="text-xl font-bold text-blue-700">
                        AED {form.budgetFrom ? Number(form.budgetFrom).toLocaleString() : "0"}{" "}
                        <span className="text-blue-400 font-medium">–</span>{" "}
                        AED {form.budgetTo ? Number(form.budgetTo).toLocaleString() : "0"}
                      </p>
                      {form.paymentMethod && <p className="text-xs text-blue-400 mt-0.5">via {form.paymentMethod}</p>}
                    </div>
                  )}
                </div>
              )}

              {/* Step 4 — Property */}
              {step === 4 && (
                <div className="grid grid-cols-2 gap-4">

                  {/* Tier 1: Asset Class — value is the name string */}
                  <SelectField
                    label="Asset Class"
                    value={form.propertyAssetClass}
                    onChange={(v) => setForm((p) => ({
                      ...p,
                      propertyAssetClass:     v,
                      propertyMasterCategory: "",   // reset downstream
                      propertySubCategory:    "",
                    }))}
                    options={propertyAssetClasses.map((a) => ({ value: a.name, label: a.name }))}
                    placeholder="Select asset class"
                  />

                  {/* Tier 2: Master Category — filtered where assetClassName === selected asset class name */}
                  <SelectField
                    key={`mc-${form.propertyAssetClass}`}
                    label="Property Master Category"
                    value={form.propertyMasterCategory}
                    onChange={(v) => setForm((p) => ({
                      ...p,
                      propertyMasterCategory: v,
                      propertySubCategory:    "",   // reset downstream
                    }))}
                    options={filteredMasterCategories.map((m) => ({ value: m.name, label: m.name }))}
                    disabled={!form.propertyAssetClass}
                    placeholder={
                      !form.propertyAssetClass          ? "Select asset class first"
                      : filteredMasterCategories.length === 0 ? "No categories for this class"
                      : "Select master category"
                    }
                  />

                  {/* Tier 3: Sub Category — filtered where masterCategoryName === selected master category name */}
                  <SelectField
                    key={`sc-${form.propertyMasterCategory}`}
                    label="Property Sub Category"
                    value={form.propertySubCategory}
                    onChange={set("propertySubCategory")}
                    options={filteredSubCategories.map((s) => ({ value: s.name, label: s.name }))}
                    disabled={!form.propertyMasterCategory}
                    placeholder={
                      !form.propertyMasterCategory          ? "Select master category first"
                      : filteredSubCategories.length === 0  ? "No sub-categories for this master"
                      : "Select sub category"
                    }
                  />

                  {/* Live breadcrumb trail */}
                  {form.propertyAssetClass && (
                    <div className="col-span-2 flex items-center gap-1.5 text-xs -mt-1 mb-1">
                      <span className="font-semibold text-slate-600">{form.propertyAssetClass}</span>
                      {form.propertyMasterCategory && (
                        <><span className="text-slate-300">›</span>
                        <span className="font-semibold text-slate-600">{form.propertyMasterCategory}</span></>
                      )}
                      {form.propertySubCategory && (
                        <><span className="text-slate-300">›</span>
                        <span className="font-semibold text-slate-600">{form.propertySubCategory}</span></>
                      )}
                    </div>
                  )}

                  {/* Location / Project */}
                  <SelectField
                    key="master-location"
                    label="Master Location" value={form.masterLocation}
                    onChange={(v) => setForm((p) => ({ ...p, masterLocation: v, project: "" }))}
                    options={locations.map((l) => ({
                      value: l.developmentEnglishName,
                      label: l.city ? `${l.developmentEnglishName} — ${l.city}` : l.developmentEnglishName,
                    }))}
                    placeholder="Select master location"
                  />
                  <SelectField
                    key={`project-${form.masterLocation}`}
                    label="Project" value={form.project} onChange={set("project")}
                    options={filteredProjects.map((p) => ({ value: p.projectName, label: p.projectName }))}
                    disabled={!form.masterLocation}
                    placeholder={form.masterLocation ? "Select project" : "Select location first"}
                  />

                  {/* No. of Bedrooms — dynamically fetched from /api/bedrooms */}
                  <SelectField
                    label="No. of Bedrooms"
                    value={form.noOfBedroom}
                    onChange={set("noOfBedroom")}
                    options={bedrooms.map((b) => ({ value: b.label, label: b.label }))}
                    placeholder="Select bedrooms"
                  />
                </div>
              )}

              {/* Step 5 — Requirements */}
              {step === 5 && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <Label text="Requirement Details" />
                    <textarea value={form.requirementDetails} onChange={(e) => set("requirementDetails")(e.target.value)}
                      rows={6} placeholder="Detailed client requirements, preferences, must-haves…"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm
                        focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400 resize-none transition-all" />
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-100/80 border-b border-slate-200">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Lead Summary</p>
                    </div>
                    <div className="px-4 py-3 grid grid-cols-2 gap-x-8 gap-y-2">
                      {([
                        ["Lead Date",       form.leadDate],
                        ["Status",          statuses.find((s) => s._id === form.leadStatusId)?.name     ?? "—"],
                        ["Method",          methods.find((m) => m._id === form.marketingMethodId)?.name ?? "—"],
                        ["Source",          sources.find((s) => s._id === form.marketingSourceId)?.name ?? "—"],
                        ["Assigned To",     assignedUser ? userName(assignedUser) : "—"],
                        ["Customer",        form.customerName || "—"],
                        ["Payment",         form.paymentMethod || "—"],
                        ["Budget",          form.budgetFrom && form.budgetTo
                          ? `AED ${Number(form.budgetFrom).toLocaleString()} – ${Number(form.budgetTo).toLocaleString()}` : "—"],
                        ["Asset Class",     form.propertyAssetClass     || "—"],
                        ["Master Category", form.propertyMasterCategory || "—"],
                        ["Sub Category",    form.propertySubCategory    || "—"],
                        ["Location",        form.masterLocation || "—"],
                        ["Project",         form.project        || "—"],
                        ["Bedrooms",        form.noOfBedroom    || "—"],
                      ] as [string, string][]).map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-2 py-0.5 border-b border-slate-100 last:border-0">
                          <span className="text-xs text-slate-400 shrink-0">{k}</span>
                          <span className="text-xs font-semibold text-slate-700 text-right truncate">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/60">
          <Button type="button" variant="outline" onClick={handleBack} disabled={step === 1 || saving}
            className="flex items-center gap-2 text-sm border-slate-200 text-slate-600">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}
              className="text-sm text-slate-400 hover:text-slate-600">Cancel</Button>
            {step < STEPS.length ? (
              <Button type="button" onClick={handleNext}
                className="flex items-center gap-2 text-sm bg-blue-600 hover:bg-blue-700 min-w-[90px]">
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleSubmit} disabled={saving || loading}
                className="min-w-[130px] bg-blue-600 hover:bg-blue-700 text-sm">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editId ? "Save Changes" : "Create Lead"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}