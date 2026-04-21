"use client"
import { useState, useEffect, useCallback, useMemo, memo, useRef } from "react"
import { cachedFetch, fetchRoomSubs, fetchCustomerMasters, fetchCustomerSubs, fetchSupplierContacts } from "./inventory/api"
import { SelectField, InputField, FieldGroup } from "./inventory/fields"
import { emptyForm, EMPTY_API_DATA } from "./inventory/types"
import type { InventoryFormData, ApiItem, ApiData, SelectOption } from "./inventory/types"

export type { InventoryFormData }
export { emptyForm }

// ─── Payment Plan Types ────────────────────────────────────────────────────────
export interface SelectedPaymentPlan {
  slotKey: string
  planId: string
  planName: string
  totalPct: number
}

interface PaymentPlan {
  _id: string
  planName: string
  totalPct: number
  installments: { date: string; constructionPct: number; installmentPct: number }[]
}

const SECTIONS = [
  { id: "project",  label: "Project",   icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" },
  { id: "unit",     label: "Unit Info", icon: "M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" },
  { id: "rooms",    label: "Rooms",     icon: "M3 12h18M3 12V8a2 2 0 012-2h14a2 2 0 012 2v4M3 12v4a1 1 0 001 1h16a1 1 0 001-1v-4" },
  { id: "pricing",  label: "Pricing",   icon: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" },
  { id: "supplier", label: "Supplier",  icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" },
  { id: "status",   label: "Status",    icon: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" },
] as const

type SectionId = typeof SECTIONS[number]["id"]

function toOpts(arr: ApiItem[]): SelectOption[] {
  return arr.map((a) => ({ value: a._id, label: a.name ?? a.label ?? "" }))
}
function resolveLabel(opts: SelectOption[], id: string): string {
  return opts.find((o) => o.value === id)?.label ?? ""
}

// ─── Payment Plan Selector ─────────────────────────────────────────────────────

function PlanDropdownInline({
  slotIndex,
  plans,
  selectedPlanId,
  excludedIds,
  onSelect,
  onRemove,
}: {
  slotIndex: number
  plans: PaymentPlan[]
  selectedPlanId: string
  excludedIds: string[]
  onSelect: (plan: PaymentPlan) => void
  onRemove: () => void
}) {
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  const selected = plans.find((p) => p._id === selectedPlanId)
  const available = plans.filter((p) => !excludedIds.includes(p._id) || p._id === selectedPlanId)

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const LABELS = ["Payment Plan 1", "Payment Plan 2", "Payment Plan 3", "Payment Plan 4", "Payment Plan 5"]

  return (
    <div className="border border-gray-200 rounded-xl overflow-visible bg-white">
      {/* Slot header */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-100 rounded-t-xl">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded-md bg-gray-900 flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-gray-600">{LABELS[slotIndex]}</span>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="h-6 w-6 flex items-center justify-center rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {/* Dropdown */}
      <div className="px-3 pt-2.5 pb-3" ref={ref}>
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm hover:border-gray-300 transition text-left"
          >
            {selected ? (
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="font-medium text-gray-800 truncate">{selected.planName}</span>
                <span className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  selected.totalPct === 100
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                }`}>
                  {selected.totalPct}%
                </span>
              </div>
            ) : (
              <span className="text-gray-400 text-sm">Select a payment plan…</span>
            )}
            <svg className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {open && (
            <div className="absolute z-[9999] top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-2xl">
              {available.length === 0 ? (
                <p className="px-4 py-3 text-sm text-gray-400 text-center">No plans available</p>
              ) : (
                <div className="max-h-56 overflow-y-auto divide-y divide-gray-50">
                  {available.map((plan) => (
                    <div key={plan._id}>
                      <div
                        className={`flex items-center gap-2 px-3 py-2.5 hover:bg-gray-50 transition cursor-pointer ${selectedPlanId === plan._id ? "bg-gray-50" : ""}`}
                        onClick={() => { onSelect(plan); setOpen(false); setPreview(null) }}
                      >
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium truncate ${selectedPlanId === plan._id ? "text-gray-900" : "text-gray-700"}`}>
                            {plan.planName}
                          </p>
                          <p className="text-xs text-gray-400">{plan.installments.length} installments</p>
                        </div>
                        <span className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          plan.totalPct === 100
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                        }`}>
                          {plan.totalPct}%
                        </span>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setPreview((v) => v === plan._id ? null : plan._id) }}
                          className="text-[10px] text-gray-400 hover:text-gray-700 px-1.5 py-0.5 rounded border border-gray-200 hover:border-gray-300 transition shrink-0"
                        >
                          {preview === plan._id ? "Hide" : "Preview"}
                        </button>
                      </div>

                      {preview === plan._id && (
                        <div className="px-3 pb-2.5 bg-gray-50 border-t border-gray-100">
                          <table className="w-full text-xs mt-2">
                            <thead>
                              <tr className="text-gray-400">
                                <th className="text-left font-semibold pb-1.5">Milestone</th>
                                <th className="text-right font-semibold pb-1.5">Constr.</th>
                                <th className="text-right font-semibold pb-1.5">Installmt.</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {plan.installments.map((inst, i) => (
                                <tr key={i}>
                                  <td className="py-1 text-gray-600">{inst.date || "—"}</td>
                                  <td className="py-1 text-right text-gray-500">{inst.constructionPct}%</td>
                                  <td className="py-1 text-right font-semibold text-gray-800">{inst.installmentPct}%</td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="border-t border-gray-200">
                                <td className="pt-1.5 text-gray-500 font-semibold">Total</td>
                                <td />
                                <td className={`pt-1.5 text-right font-bold ${plan.totalPct === 100 ? "text-emerald-600" : "text-amber-600"}`}>
                                  {plan.totalPct}%
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected plan compact summary */}
        {selected && (
          <div className="mt-2 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">Schedule</span>
              <span className={`text-[10px] font-bold ${selected.totalPct === 100 ? "text-emerald-600" : "text-amber-600"}`}>
                {selected.totalPct}% total
              </span>
            </div>
            <div className="space-y-0.5">
              {selected.installments.map((inst, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-gray-500 truncate flex-1 mr-2">{inst.date || `Step ${i + 1}`}</span>
                  <span className="text-gray-800 font-semibold shrink-0">{inst.installmentPct}%</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Payment Plans Manager ─────────────────────────────────────────────────────

const SLOT_KEYS = ["payment1", "paymentPlan2", "paymentPlan3", "paymentPlan4", "paymentPlan5"]

function PaymentPlansManager({
  projectId,
  selections,
  onChange,
}: {
  projectId: string
  selections: SelectedPaymentPlan[]
  onChange: (s: SelectedPaymentPlan[]) => void
}) {
  const [plans, setPlans]     = useState<PaymentPlan[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  useEffect(() => {
    if (!projectId) { setPlans([]); return }
    setLoading(true)
    setError(null)
    fetch(`/api/payment-plans?projectId=${projectId}`)
      .then((r) => r.json())
      .then((data) => setPlans(Array.isArray(data) ? data : []))
      .catch(() => setError("Failed to load payment plans."))
      .finally(() => setLoading(false))
  }, [projectId])

  const addSlot = () => {
    if (selections.length >= 5) return
    onChange([...selections, { slotKey: SLOT_KEYS[selections.length], planId: "", planName: "", totalPct: 0 }])
  }

  const removeSlot = (idx: number) => {
    onChange(
      selections
        .filter((_, i) => i !== idx)
        .map((s, i) => ({ ...s, slotKey: SLOT_KEYS[i] }))
    )
  }

  const selectPlan = (idx: number, plan: PaymentPlan) => {
    onChange(
      selections.map((s, i) =>
        i === idx ? { ...s, planId: plan._id, planName: plan.planName, totalPct: plan.totalPct } : s
      )
    )
  }

  if (!projectId) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 px-4 py-3">
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
        Select a project first to load payment plans
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 rounded-xl border border-gray-100">
        <svg className="animate-spin h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        <span className="text-xs text-gray-400">Loading payment plans…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</div>
    )
  }

  if (plans.length === 0) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 px-4 py-3">
        <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
        No payment plans found for this project
      </div>
    )
  }

  const selectedPlanIds = selections.map((s) => s.planId).filter(Boolean)

  return (
    <div className="space-y-3">
      {selections.map((sel, idx) => (
        <PlanDropdownInline
          key={sel.slotKey}
          slotIndex={idx}
          plans={plans}
          selectedPlanId={sel.planId}
          excludedIds={selectedPlanIds.filter((id) => id !== sel.planId)}
          onSelect={(plan) => selectPlan(idx, plan)}
          onRemove={() => removeSlot(idx)}
        />
      ))}

      {selections.length < Math.min(5, plans.length) && (
        <button
          type="button"
          onClick={addSlot}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-gray-300 text-sm text-gray-500 font-medium hover:bg-gray-50 hover:border-gray-400 hover:text-gray-700 transition"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Payment Plan {selections.length > 0 ? selections.length + 1 : ""}
        </button>
      )}

      {selections.length > 0 && (
        <p className="text-[11px] text-gray-400 px-0.5">
          Each plan can only be selected once. Already selected plans are hidden from other slots.
        </p>
      )}
    </div>
  )
}

// ─── Section: Project & Classification ───────────────────────────────────────
const SectionProject = memo(function SectionProject({
  form,
  apiData,
  projectOpts,
  projectsLoading,
  onChange,
}: {
  form: InventoryFormData
  apiData: ApiData
  projectOpts: SelectOption[]
  projectsLoading: boolean
  onChange: (key: keyof InventoryFormData, value: string) => void
}) {
  const locationOpts = useMemo(() =>
    apiData.locations.map((l) => ({
      value: l._id,
      label: l.developmentEnglishName ? `${l.developmentEnglishName} — ${l.city}` : (l.name ?? l._id),
    })), [apiData.locations])

  const assetOpts      = useMemo(() => toOpts(apiData.assetClasses),      [apiData.assetClasses])
  const masterCatOpts  = useMemo(() =>
    toOpts(apiData.masterCategories.filter((m) => !form.propertyAssetClassId || m.assetClassId === form.propertyAssetClassId)),
    [apiData.masterCategories, form.propertyAssetClassId])
  const subCatOpts     = useMemo(() =>
    toOpts(apiData.subCategories.filter((s) => !form.propertyMasterCategoryId || s.masterCategoryId === form.propertyMasterCategoryId)),
    [apiData.subCategories, form.propertyMasterCategoryId])
  const purposeOpts    = useMemo(() => toOpts(apiData.purposes),          [apiData.purposes])
  const subPurposeOpts = useMemo(() =>
    toOpts(apiData.subPurposes.filter((s) => !form.purposeId || s.customerPurposeId === form.purposeId)),
    [apiData.subPurposes, form.purposeId])

  return (
    <div className="space-y-6">
      <FieldGroup label="Location & Project">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Location"
            value={form.locationId}
            onChange={(v) => {
              onChange("locationId", v)
              onChange("locationName", resolveLabel(locationOpts, v))
              // Clear project when location changes
              onChange("projectId", "")
              onChange("projectName", "")
            }}
            options={locationOpts}
            placeholder={apiData.locations.length === 0 ? "Loading…" : "Select location…"}
            disabled={apiData.locations.length === 0}
          />
          <SelectField
            label="Project"
            value={form.projectId}
            onChange={(v) => {
              onChange("projectId", v)
              onChange("projectName", resolveLabel(projectOpts, v))
            }}
            options={projectOpts}
            placeholder={
              !form.locationId
                ? "Select location first"
                : projectsLoading
                ? "Loading…"
                : projectOpts.length === 0
                ? "No projects found"
                : "Select project…"
            }
            disabled={!form.locationId || projectsLoading}
          />
        </div>
      </FieldGroup>

      <FieldGroup label="Classification">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Asset Class"
            value={form.propertyAssetClassId}
            onChange={(v) => {
              onChange("propertyAssetClassId", v)
              onChange("propertyAssetClassName", resolveLabel(assetOpts, v))
              onChange("propertyMasterCategoryId", ""); onChange("propertyMasterCategoryName", "")
              onChange("propertySubCategoryId", ""); onChange("propertySubCategoryName", "")
            }}
            options={assetOpts}
            placeholder={apiData.assetClasses.length === 0 ? "Loading…" : "Select asset class…"}
          />
          <SelectField
            label="Master Category"
            value={form.propertyMasterCategoryId}
            onChange={(v) => {
              onChange("propertyMasterCategoryId", v)
              onChange("propertyMasterCategoryName", resolveLabel(masterCatOpts, v))
              onChange("propertySubCategoryId", ""); onChange("propertySubCategoryName", "")
            }}
            options={masterCatOpts}
            placeholder={!form.propertyAssetClassId ? "Select asset class first" : "Select master category…"}
            disabled={!form.propertyAssetClassId}
          />
          <SelectField
            label="Sub Category"
            value={form.propertySubCategoryId}
            onChange={(v) => {
              onChange("propertySubCategoryId", v)
              onChange("propertySubCategoryName", resolveLabel(subCatOpts, v))
            }}
            options={subCatOpts}
            placeholder={!form.propertyMasterCategoryId ? "Select master category first" : "Select sub category…"}
            disabled={!form.propertyMasterCategoryId}
          />
        </div>
      </FieldGroup>

      <FieldGroup label="Purpose">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Purpose"
            value={form.purposeId}
            onChange={(v) => {
              onChange("purposeId", v)
              onChange("purposeName", resolveLabel(purposeOpts, v))
              onChange("subPurposeId", ""); onChange("subPurposeName", "")
            }}
            options={purposeOpts}
            placeholder={apiData.purposes.length === 0 ? "Loading…" : "Select purpose…"}
          />
          <SelectField
            label="Sub Purpose"
            value={form.subPurposeId}
            onChange={(v) => {
              onChange("subPurposeId", v)
              onChange("subPurposeName", resolveLabel(subPurposeOpts, v))
            }}
            options={subPurposeOpts}
            placeholder={!form.purposeId ? "Select purpose first" : "Select sub purpose…"}
            disabled={!form.purposeId}
          />
          <InputField label="Marketing Rights" value={form.marketingRights} onChange={(v) => onChange("marketingRights", v)} />
          <div className="sm:col-span-2">
            <InputField label="Customer Remarks" value={form.customerRemarks} onChange={(v) => onChange("customerRemarks", v)} placeholder="Enter remarks…" />
          </div>
        </div>
      </FieldGroup>
    </div>
  )
})

// ─── Section: Unit Info ───────────────────────────────────────────────────────
const SectionUnit = memo(function SectionUnit({
  form, onChange,
}: {
  form: InventoryFormData
  onChange: (key: keyof InventoryFormData, value: string) => void
}) {
  return (
    <div className="space-y-6">
      <FieldGroup label="Size">
        <div className="grid grid-cols-3 gap-3">
          <InputField label="Unit Number" value={form.unitNumber} onChange={(v) => onChange("unitNumber", v)} placeholder="e.g. U-101" />
          <InputField label="BUA Sq. Ft."  value={form.buaSqFt}    onChange={(v) => onChange("buaSqFt", v)}   type="number" />
          <InputField label="Plot Sq. Ft." value={form.plotSqFt}   onChange={(v) => onChange("plotSqFt", v)}  type="number" />
        </div>
      </FieldGroup>
      <FieldGroup label="Design">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <InputField label="Floor"       value={form.unitFloor}      onChange={(v) => onChange("unitFloor", v)}      type="number" />
          <InputField label="Interior"    value={form.unitInterior}   onChange={(v) => onChange("unitInterior", v)} />
          <InputField label="Exterior"    value={form.unitExterior}   onChange={(v) => onChange("unitExterior", v)} />
          <InputField label="Design View" value={form.unitDesignView} onChange={(v) => onChange("unitDesignView", v)} />
          <SelectField
            label="Furnished Status"
            value={form.furnishedStatus}
            onChange={(v) => onChange("furnishedStatus", v)}
            options={[
              { value: "Furnished",      label: "Furnished" },
              { value: "Unfurnished",    label: "Unfurnished" },
              { value: "Semi-Furnished", label: "Semi-Furnished" },
            ]}
          />
          <InputField label="Unit View" value={form.unitView} onChange={(v) => onChange("unitView", v)} />
        </div>
      </FieldGroup>
    </div>
  )
})

// ─── Section: Rooms & Outdoor ─────────────────────────────────────────────────
const SectionRooms = memo(function SectionRooms({
  form, apiData, addlRoomSubs, onFetchRoomSub, onChange,
}: {
  form: InventoryFormData
  apiData: ApiData
  addlRoomSubs: Record<string, ApiItem[]>
  onFetchRoomSub: (masterId: string) => void
  onChange: (key: keyof InventoryFormData, value: string) => void
}) {
  const [roomCount, setRoomCount] = useState(() => {
    let c = 1
    if (form.additionalRoom2MasterId) c = 2
    if (form.additionalRoom3MasterId) c = 3
    if (form.additionalRoom4MasterId) c = 4
    return c
  })

  const balconies  = useMemo(() => apiData.outdoorAreas.filter((a) => a.type === "balcony"), [apiData.outdoorAreas])
  const terraces   = useMemo(() => apiData.outdoorAreas.filter((a) => a.type === "terrace"), [apiData.outdoorAreas])
  const masterOpts = useMemo(() => toOpts(apiData.addlRoomMasters),  [apiData.addlRoomMasters])
  const bedroomOpts = useMemo(() => apiData.bedrooms.map((b) => ({ value: b._id, label: b.label ?? "" })), [apiData.bedrooms])

  const ROOM_KEYS = useMemo(() => [
    { master: "additionalRoom1MasterId" as const, masterName: "additionalRoom1MasterName" as const, sub: "additionalRoom1SubId" as const, subName: "additionalRoom1SubName" as const },
    { master: "additionalRoom2MasterId" as const, masterName: "additionalRoom2MasterName" as const, sub: "additionalRoom2SubId" as const, subName: "additionalRoom2SubName" as const },
    { master: "additionalRoom3MasterId" as const, masterName: "additionalRoom3MasterName" as const, sub: "additionalRoom3SubId" as const, subName: "additionalRoom3SubName" as const },
    { master: "additionalRoom4MasterId" as const, masterName: "additionalRoom4MasterName" as const, sub: "additionalRoom4SubId" as const, subName: "additionalRoom4SubName" as const },
  ], [])

  return (
    <div className="space-y-6">
      <FieldGroup label="Bedrooms & Washrooms">
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="No. of Bedrooms"
            value={form.numberOfBedroomsId}
            onChange={(v) => { onChange("numberOfBedroomsId", v); onChange("numberOfBedroomsName", apiData.bedrooms.find((b) => b._id === v)?.label ?? "") }}
            options={bedroomOpts}
            placeholder={apiData.bedrooms.length === 0 ? "Loading…" : "Select bedrooms…"}
          />
          <InputField label="No. of Washrooms" value={form.numberOfWashrooms} onChange={(v) => onChange("numberOfWashrooms", v)} type="number" />
        </div>
      </FieldGroup>

      <FieldGroup label="Outdoor Areas">
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Balcony"
            value={form.balconyId}
            onChange={(v) => { onChange("balconyId", v); onChange("balconyName", balconies.find((b) => b._id === v)?.name ?? "") }}
            options={balconies.map((b) => ({ value: b._id, label: b.name ?? "" }))}
            placeholder={apiData.outdoorAreas.length === 0 ? "Loading…" : "Select balcony…"}
          />
          <SelectField
            label="Terrace"
            value={form.terraceId}
            onChange={(v) => { onChange("terraceId", v); onChange("terraceName", terraces.find((t) => t._id === v)?.name ?? "") }}
            options={terraces.map((t) => ({ value: t._id, label: t.name ?? "" }))}
            placeholder={apiData.outdoorAreas.length === 0 ? "Loading…" : "Select terrace…"}
          />
        </div>
      </FieldGroup>

      <FieldGroup label="Additional Rooms">
        <div className="space-y-2.5">
          {Array.from({ length: roomCount }).map((_, idx) => {
            const rk = ROOM_KEYS[idx]
            const masterId = form[rk.master]
            const subOpts: SelectOption[] = (addlRoomSubs[masterId] ?? []).map((s) => ({ value: s._id, label: s.name ?? "" }))
            return (
              <div key={idx} className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="col-span-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Room {idx + 1}</span>
                  {idx === roomCount - 1 && idx > 0 && (
                    <button
                      onClick={() => {
                        onChange(rk.master, ""); onChange(rk.masterName, "")
                        onChange(rk.sub, ""); onChange(rk.subName, "")
                        setRoomCount((c) => c - 1)
                      }}
                      className="text-[11px] font-semibold text-red-400 hover:text-red-600 transition"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <SelectField
                  label="Room Type"
                  value={masterId}
                  onChange={(v) => {
                    onChange(rk.master, v); onChange(rk.masterName, resolveLabel(masterOpts, v))
                    onChange(rk.sub, ""); onChange(rk.subName, "")
                    if (v) onFetchRoomSub(v)
                  }}
                  options={masterOpts}
                  placeholder={apiData.addlRoomMasters.length === 0 ? "Loading…" : "Select type…"}
                />
                <SelectField
                  label="Sub Type"
                  value={form[rk.sub]}
                  onChange={(v) => { onChange(rk.sub, v); onChange(rk.subName, resolveLabel(subOpts, v)) }}
                  options={subOpts}
                  placeholder={!masterId ? "Select type first" : (addlRoomSubs[masterId] ? "Select sub type…" : "Loading…")}
                  disabled={!masterId}
                />
              </div>
            )
          })}
          {roomCount < 4 && (
            <button
              onClick={() => setRoomCount((c) => c + 1)}
              className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 border border-dashed border-gray-200 rounded-xl px-4 py-2.5 w-full hover:border-gray-300 hover:bg-gray-50 transition"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Room {roomCount < 4 ? `(${4 - roomCount} remaining)` : ""}
            </button>
          )}
        </div>
      </FieldGroup>
    </div>
  )
})

// ─── Section: Pricing ─────────────────────────────────────────────────────────
const SectionPricing = memo(function SectionPricing({
  form,
  onChange,
  paymentPlans,
  onPaymentPlansChange,
}: {
  form: InventoryFormData
  onChange: (key: keyof InventoryFormData, value: string) => void
  paymentPlans: SelectedPaymentPlan[]
  onPaymentPlansChange: (s: SelectedPaymentPlan[]) => void
}) {
  return (
    <div className="space-y-6">
      <FieldGroup label="Unit Cost">
        <div className="grid grid-cols-2 gap-3">
          <InputField label="Per Sq. Ft."        value={form.perSqFt}     onChange={(v) => onChange("perSqFt", v)}     type="number" />
          <InputField label="Total Amount (AED)"  value={form.totalAmount} onChange={(v) => onChange("totalAmount", v)} type="number" />
        </div>
      </FieldGroup>

      <FieldGroup label="Payment Plans">
        <PaymentPlansManager
          projectId={form.projectId}
          selections={paymentPlans}
          onChange={onPaymentPlansChange}
        />
      </FieldGroup>

      <FieldGroup label="Resale Price">
        <div className="grid grid-cols-3 gap-3">
          <InputField label="Purchase Price"  value={form.purchasePrice}      onChange={(v) => onChange("purchasePrice", v)}      type="number" />
          <InputField label="Current Market"  value={form.currentMarketPrice} onChange={(v) => onChange("currentMarketPrice", v)} type="number" />
          <InputField label="Asking Price"    value={form.askingPriceResale}  onChange={(v) => onChange("askingPriceResale", v)}  type="number" />
        </div>
      </FieldGroup>

      <FieldGroup label="Rental Price">
        <div className="grid grid-cols-2 gap-3">
          <InputField label="Market Rate"  value={form.marketRate}       onChange={(v) => onChange("marketRate", v)}       type="number" />
          <InputField label="Asking Price" value={form.askingPriceRental} onChange={(v) => onChange("askingPriceRental", v)} type="number" />
        </div>
      </FieldGroup>

      <FieldGroup label="Payment Summary">
        <div className="grid grid-cols-3 gap-3">
          <InputField label="Paid to Developer" value={form.paidToDeveloper}    onChange={(v) => onChange("paidToDeveloper", v)}    type="number" />
          <InputField label="Premium / Loss"    value={form.premiumLoss}        onChange={(v) => onChange("premiumLoss", v)}        type="number" />
          <InputField label="Payable to Dev."   value={form.payableToDeveloper} onChange={(v) => onChange("payableToDeveloper", v)} type="number" />
        </div>
      </FieldGroup>
    </div>
  )
})

// ─── Section: Supplier ────────────────────────────────────────────────────────
const SectionSupplier = memo(function SectionSupplier({
  form, onChange,
}: {
  form: InventoryFormData
  onChange: (key: keyof InventoryFormData, value: string) => void
}) {
  const [segments,        setSegments]        = useState<ApiItem[]>([])
  const [masters,         setMasters]         = useState<ApiItem[]>([])
  const [subs,            setSubs]            = useState<ApiItem[]>([])
  const [contacts,        setContacts]        = useState<ApiItem[]>([])
  const [contactSearch,   setContactSearch]   = useState("")
  const [loadingSegs,     setLoadingSegs]     = useState(false)
  const [loadingMasters,  setLoadingMasters]  = useState(false)
  const [loadingSubs,     setLoadingSubs]     = useState(false)
  const [loadingContacts, setLoadingContacts] = useState(false)

  useEffect(() => {
    setLoadingSegs(true)
    fetch("/api/customer-segments")
      .then((r) => r.json())
      .then((data) => {
        const d = data as Record<string, unknown>
        const arr = d.success ? (d.data as ApiItem[] ?? []) : (Array.isArray(data) ? data : [])
        setSegments(arr)
      })
      .catch(() => setSegments([]))
      .finally(() => setLoadingSegs(false))
  }, [])

  useEffect(() => {
    if (!form.supplierSegmentId) { setMasters([]); return }
    setLoadingMasters(true)
    fetchCustomerMasters(form.supplierSegmentId)
      .then((data) => setMasters(data as ApiItem[]))
      .catch(() => setMasters([]))
      .finally(() => setLoadingMasters(false))
  }, [form.supplierSegmentId])

  useEffect(() => {
    if (!form.supplierType) { setSubs([]); return }
    setLoadingSubs(true)
    fetchCustomerSubs(form.supplierType)
      .then((data) => setSubs(data as ApiItem[]))
      .catch(() => setSubs([]))
      .finally(() => setLoadingSubs(false))
  }, [form.supplierType])

  useEffect(() => {
    if (!form.supplierSubType) { setContacts([]); setContactSearch(""); return }
    setLoadingContacts(true)
    fetchSupplierContacts(form.supplierSubType)
      .then((data) => setContacts(data as ApiItem[]))
      .catch(() => setContacts([]))
      .finally(() => setLoadingContacts(false))
  }, [form.supplierSubType])

  const handleContactSearch = useCallback(() => {
    if (!form.supplierSubType) return
    setLoadingContacts(true)
    fetchSupplierContacts(form.supplierSubType, contactSearch)
      .then((data) => setContacts(data as ApiItem[]))
      .catch(() => setContacts([]))
      .finally(() => setLoadingContacts(false))
  }, [form.supplierSubType, contactSearch])

  const segmentOpts = useMemo(() => toOpts(segments), [segments])
  const masterOpts  = useMemo(() => toOpts(masters),   [masters])
  const subOpts     = useMemo(() => toOpts(subs),       [subs])
  const contactOpts = useMemo(() =>
    contacts.map((c) => ({
      value: c._id,
      label: (c as Record<string, unknown>).contactName as string ?? c.name ?? c._id,
    })), [contacts])

  return (
    <div className="space-y-6">
      <FieldGroup label="Supplier Details">
        <div className="grid grid-cols-2 gap-3">
          <InputField label="Date"          value={form.supplierDate} onChange={(v) => onChange("supplierDate", v)} type="date" />
          <InputField label="Supplier Name" value={form.supplierName} onChange={(v) => onChange("supplierName", v)} />
        </div>
      </FieldGroup>

      <FieldGroup label="Customer Segment">
        <SelectField
          label="Segment"
          value={form.supplierSegmentId}
          onChange={(v) => {
            onChange("supplierSegmentId", v)
            onChange("supplierSegmentName", resolveLabel(segmentOpts, v))
            onChange("supplierType", ""); onChange("supplierTypeName", "")
            onChange("supplierSubType", ""); onChange("supplierSubTypeName", "")
          }}
          options={segmentOpts}
          placeholder={loadingSegs ? "Loading…" : segments.length === 0 ? "No segments available" : "Select segment…"}
          disabled={loadingSegs}
        />
      </FieldGroup>

      <FieldGroup label="Category">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Master Category"
            value={form.supplierType}
            onChange={(v) => {
              onChange("supplierType", v)
              onChange("supplierTypeName", resolveLabel(masterOpts, v))
              onChange("supplierSubType", ""); onChange("supplierSubTypeName", "")
            }}
            options={masterOpts}
            placeholder={!form.supplierSegmentId ? "Select segment first" : loadingMasters ? "Loading…" : masters.length === 0 ? "No categories available" : "Select master category…"}
            disabled={!form.supplierSegmentId || loadingMasters}
          />
          <SelectField
            label="Sub Category"
            value={form.supplierSubType}
            onChange={(v) => {
              onChange("supplierSubType", v)
              onChange("supplierSubTypeName", resolveLabel(subOpts, v))
            }}
            options={subOpts}
            placeholder={!form.supplierType ? "Select master category first" : loadingSubs ? "Loading…" : subs.length === 0 ? "No sub categories available" : "Select sub category…"}
            disabled={!form.supplierType || loadingSubs}
          />
        </div>
      </FieldGroup>

      {form.supplierSubType && (
        <FieldGroup label="Supplier Contact">
          <div className="space-y-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleContactSearch()}
                  placeholder="Search contacts…"
                  className="w-full border border-gray-200 rounded-lg pl-8 pr-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-shadow"
                />
                <svg className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
                </svg>
              </div>
              <button
                onClick={handleContactSearch}
                disabled={loadingContacts}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-900 hover:bg-gray-700 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {loadingContacts
                  ? <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                  : <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" /></svg>
                }
                Search
              </button>
            </div>
            <SelectField
              label="Contact Name"
              value={form.supplierName}
              onChange={(v) => {
                const chosen = contacts.find((c) => c._id === v)
                const name = (chosen as Record<string, unknown>)?.contactName as string ?? chosen?.name ?? ""
                onChange("supplierName", name)
              }}
              options={contactOpts}
              placeholder={loadingContacts ? "Loading…" : contacts.length === 0 ? "No contacts found" : "Select contact…"}
              disabled={loadingContacts || contacts.length === 0}
            />
            {contacts.length > 0 && (
              <p className="text-[11px] text-gray-400">{contacts.length} contact{contacts.length !== 1 ? "s" : ""} found</p>
            )}
          </div>
        </FieldGroup>
      )}
    </div>
  )
})

// ─── Section: Status ──────────────────────────────────────────────────────────
const SectionStatus = memo(function SectionStatus({
  form, onChange,
}: {
  form: InventoryFormData
  onChange: (key: keyof InventoryFormData, value: string) => void
}) {
  return (
    <div className="space-y-6">
      <FieldGroup label="Record Status">
        <div className="grid grid-cols-2 gap-3">
          {(["active", "inactive"] as const).map((s) => (
            <button
              key={s}
              onClick={() => onChange("status", s)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                form.status === s
                  ? s === "active"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-gray-400 bg-gray-50 text-gray-700"
                  : "border-gray-100 text-gray-400 hover:border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${s === "active" ? "bg-emerald-500" : "bg-gray-400"} ${form.status === s ? "ring-4 ring-current/20" : ""}`} />
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </FieldGroup>
    </div>
  )
})

// ─── Nav Sidebar ──────────────────────────────────────────────────────────────
const NavSidebar = memo(function NavSidebar({
  active, onSelect, completedSections,
}: {
  active: SectionId
  onSelect: (s: SectionId) => void
  completedSections: Set<SectionId>
}) {
  return (
    <div className="w-48 shrink-0 border-r border-gray-100 bg-gray-50 flex flex-col">
      <div className="px-4 pt-5 pb-3">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sections</p>
      </div>
      <nav className="flex-1 px-2 pb-4 space-y-0.5 overflow-y-auto">
        {SECTIONS.map((s) => {
          const isActive = s.id === active
          const isDone   = completedSections.has(s.id) && !isActive
          return (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
                isActive
                  ? "bg-white text-gray-900 shadow-sm border border-gray-200"
                  : "text-gray-500 hover:text-gray-900 hover:bg-white/70"
              }`}
            >
              <svg className={`w-4 h-4 shrink-0 ${isActive ? "text-gray-900" : isDone ? "text-emerald-500" : "text-gray-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={s.icon} />
              </svg>
              <span className="truncate">{s.label}</span>
              {isDone && (
                <svg className="w-3.5 h-3.5 text-emerald-500 ml-auto shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          )
        })}
      </nav>
      <div className="px-4 pb-5">
        <div className="flex gap-1.5 items-center">
          {SECTIONS.map((s) => (
            <div
              key={s.id}
              onClick={() => onSelect(s.id)}
              className={`h-1.5 flex-1 rounded-full cursor-pointer transition-colors ${
                s.id === active ? "bg-gray-900" : completedSections.has(s.id) ? "bg-emerald-400" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
})

// ─── Container ────────────────────────────────────────────────────────────────
interface InventoryModalContainerProps {
  mode?: "add" | "edit"
  initialData?: Partial<InventoryFormData> | null
  onClose?: () => void
  onSaved?: (saved: unknown) => void
}

export default function InventoryModalContainer({
  mode = "add",
  initialData = null,
  onClose,
  onSaved,
}: InventoryModalContainerProps) {
  const [form, setForm]             = useState<InventoryFormData>(() =>
    initialData ? { ...emptyForm(), ...initialData } : emptyForm())
  const [apiData, setApiData]       = useState<ApiData>(EMPTY_API_DATA)
  const [addlRoomSubs, setRoomSubs] = useState<Record<string, ApiItem[]>>({})
  const [loadErr, setLoadErr]       = useState<string | null>(null)
  const [saving, setSaving]         = useState(false)
  const [activeSection, setSection] = useState<SectionId>("project")
  const [visited, setVisited]       = useState<Set<SectionId>>(new Set(["project"]))

  // ── Payment plans state ────────────────────────────────────────────────────
  const [paymentPlans, setPaymentPlans] = useState<SelectedPaymentPlan[]>(
    () => (initialData as any)?.paymentPlans ?? []
  )

  // ── Projects: fetched dynamically based on selected location ───────────────
  const [projects, setProjects]               = useState<ApiItem[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)

  useEffect(() => {
    if (!form.locationId) {
      setProjects([])
      return
    }
    setProjectsLoading(true)
    fetch(`/api/projects?masterLocationId=${form.locationId}`)
      .then((r) => r.json())
      .then((data) => {
        // Handle both { data: [...] } and plain array responses
        const arr = Array.isArray(data) ? data : (data?.data ?? [])
        setProjects(arr)
      })
      .catch(() => setProjects([]))
      .finally(() => setProjectsLoading(false))
  }, [form.locationId])

  const projectOpts = useMemo(
    () => projects.map((p) => ({ value: p._id, label: (p as any).projectName ?? p.name ?? p._id })),
    [projects]
  )

  // Reset payment plans when project changes
  const prevProjectId = useRef(form.projectId)
  useEffect(() => {
    if (form.projectId !== prevProjectId.current) {
      setPaymentPlans([])
      prevProjectId.current = form.projectId
    }
  }, [form.projectId])

  // ── Initial data load (everything except projects) ─────────────────────────
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [locR, assetR, masterR, subCatR, purposeR, subPurpR, outdoorR, bedR, addlR] =
          await Promise.all([
            cachedFetch("/api/locations"),
            cachedFetch("/api/property-asset-class"),
            cachedFetch("/api/property-master-category"),
            cachedFetch("/api/property-sub-category"),
            cachedFetch("/api/customer-purposes"),
            cachedFetch("/api/customer-sub-purposes"),
            cachedFetch("/api/outdoor-areas"),
            cachedFetch("/api/bedrooms"),
            cachedFetch("/api/additional-rooms/masters"),
          ])
        if (cancelled) return
        setApiData({
          locations:       locR     as ApiItem[],
          projects:        [],                     // managed separately via location-dependent fetch
          assetClasses:    assetR   as ApiItem[],
          masterCategories: masterR as ApiItem[],
          subCategories:   subCatR  as ApiItem[],
          purposes:        purposeR as ApiItem[],
          subPurposes:     subPurpR as ApiItem[],
          outdoorAreas:    outdoorR as ApiItem[],
          bedrooms:        bedR     as ApiItem[],
          addlRoomMasters: addlR    as ApiItem[],
        })
        if (initialData) {
          const ids = [
            initialData.additionalRoom1MasterId,
            initialData.additionalRoom2MasterId,
            initialData.additionalRoom3MasterId,
            initialData.additionalRoom4MasterId,
          ].filter(Boolean) as string[]
          const results = await Promise.all(ids.map((id) => fetchRoomSubs(id).then((subs) => ({ id, subs: subs as ApiItem[] }))))
          if (!cancelled) {
            const map: Record<string, ApiItem[]> = {}
            results.forEach(({ id, subs }) => { map[id] = subs })
            setRoomSubs(map)
          }
        }
      } catch (err) {
        if (!cancelled) setLoadErr(err instanceof Error ? err.message : String(err))
      }
    })()
    return () => { cancelled = true }
  }, [])

  const handleChange = useCallback((key: keyof InventoryFormData, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const handleFetchRoomSub = useCallback((masterId: string) => {
    fetchRoomSubs(masterId).then((subs) => {
      setRoomSubs((prev) => ({ ...prev, [masterId]: subs as ApiItem[] }))
    })
  }, [])

  const handleSave = useCallback(async () => {
    setSaving(true)
    try {
      const url    = form._id ? `/api/project-inventory/${form._id}` : "/api/project-inventory"
      const method = form._id ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, paymentPlans }),
      })
      if (!res.ok) throw new Error(`Save failed: ${res.status}`)
      const saved = await res.json()
      onSaved?.(saved)
      onClose?.()
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }, [form, paymentPlans, onClose, onSaved])

  const handleSelectSection = useCallback((s: SectionId) => {
    setSection(s)
    setVisited((prev) => new Set([...prev, s]))
  }, [])

  const currentIdx = SECTIONS.findIndex((s) => s.id === activeSection)
  const canGoNext  = currentIdx < SECTIONS.length - 1
  const canGoPrev  = currentIdx > 0

  const handleNext = useCallback(() => { if (canGoNext) handleSelectSection(SECTIONS[currentIdx + 1].id) }, [canGoNext,  currentIdx, handleSelectSection])
  const handlePrev = useCallback(() => { if (canGoPrev) handleSelectSection(SECTIONS[currentIdx - 1].id) }, [canGoPrev,  currentIdx, handleSelectSection])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape" && !saving) onClose?.() }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [saving, onClose])

  if (loadErr) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-8 text-center space-y-4">
          <div className="h-12 w-12 rounded-full bg-red-50 flex items-center justify-center mx-auto">
            <svg className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-gray-800">Failed to load form data</p>
          <p className="text-xs text-gray-400 font-mono break-all">{loadErr}</p>
          <button onClick={onClose} className="px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold">Close</button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6">
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden"
        style={{ maxHeight: "calc(100vh - 3rem)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {mode === "add" ? "Add Inventory" : "Edit Inventory"}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {SECTIONS.find((s) => s.id === activeSection)?.label}
              {activeSection === "pricing" && form.projectId && paymentPlans.length > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[10px] font-semibold">
                  {paymentPlans.filter(p => p.planId).length} plan{paymentPlans.filter(p => p.planId).length !== 1 ? "s" : ""} selected
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M11 3L3 11M3 3l8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0">
          <NavSidebar active={activeSection} onSelect={handleSelectSection} completedSections={visited} />

          <div className="flex-1 overflow-y-auto px-6 py-5">
            {activeSection === "project" && (
              <SectionProject
                form={form}
                apiData={apiData}
                projectOpts={projectOpts}
                projectsLoading={projectsLoading}
                onChange={handleChange}
              />
            )}
            {activeSection === "unit"     && <SectionUnit     form={form} onChange={handleChange} />}
            {activeSection === "rooms"    && <SectionRooms    form={form} apiData={apiData} addlRoomSubs={addlRoomSubs} onFetchRoomSub={handleFetchRoomSub} onChange={handleChange} />}
            {activeSection === "pricing"  && (
              <SectionPricing
                form={form}
                onChange={handleChange}
                paymentPlans={paymentPlans}
                onPaymentPlansChange={setPaymentPlans}
              />
            )}
            {activeSection === "supplier" && <SectionSupplier form={form} onChange={handleChange} />}
            {activeSection === "status"   && <SectionStatus   form={form} onChange={handleChange} />}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={!canGoPrev || saving}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-500 hover:bg-white transition disabled:opacity-40"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Prev
            </button>
            <button
              onClick={handleNext}
              disabled={!canGoNext || saving}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-500 hover:bg-white transition disabled:opacity-40"
            >
              Next
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-white transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gray-900 hover:bg-gray-700 active:bg-black text-white text-sm font-semibold transition disabled:opacity-60 flex items-center gap-2 shadow-sm"
            >
              {saving && (
                <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              )}
              {saving ? "Saving…" : mode === "add" ? "+ Add Inventory" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}