"use client"
import { useEffect, useState, useCallback } from "react"
import { Sidebar } from "@/components/sidebar"
import InventoryModalContainer, { type InventoryFormData } from "@/components/InventoryModal"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"

// ─── Icons ────────────────────────────────────────────────────────────────────
function PlusIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14M5 12h14" />
    </svg>
  )
}
function RefreshIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  )
}
function SearchIcon() {
  return (
    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0" />
    </svg>
  )
}
function ChevronDownIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  )
}
function EditIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
    </svg>
  )
}
function TrashIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  )
}
function EyeIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  )
}
function CreditCardIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
    </svg>
  )
}
function FilterIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z" />
    </svg>
  )
}
function XIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

// ─── Types ────────────────────────────────────────────────────────────────────
export interface SelectedPaymentPlan {
  slotKey: string
  planId: string
  planName: string
  totalPct: number
}

interface InventoryItem {
  _id: string
  locationId: string; projectId: string
  propertyAssetClassId: string; propertyMasterCategoryId: string; propertySubCategoryId: string
  purposeId: string; subPurposeId: string
  numberOfBedroomsId: string; balconyId: string; terraceId: string
  additionalRoom1MasterId: string; additionalRoom1SubId: string
  supplierTypeName?: string
  supplierSubTypeName?: string
  additionalRoom2MasterId: string; additionalRoom2SubId: string
  additionalRoom3MasterId: string; additionalRoom3SubId: string
  additionalRoom4MasterId: string; additionalRoom4SubId: string
  locationName?: string; projectName?: string
  propertyAssetClassName?: string; propertyMasterCategoryName?: string; propertySubCategoryName?: string
  purposeName?: string; subPurposeName?: string
  numberOfBedroomsName?: string; balconyName?: string; terraceName?: string
  additionalRoom1MasterName?: string; additionalRoom1SubName?: string
  additionalRoom2MasterName?: string; additionalRoom2SubName?: string
  additionalRoom3MasterName?: string; additionalRoom3SubName?: string
  additionalRoom4MasterName?: string; additionalRoom4SubName?: string
  marketingRights: string; customerRemarks: string; unitNumber: string
  plotSqFt: string; buaSqFt: string; unitFloor: string
  unitInterior: string; unitExterior: string; unitDesignView: string
  furnishedStatus: string; unitView: string; numberOfWashrooms: string
  perSqFt: string; totalAmount: string
  // Payment plans — dynamic array replaces payment1/paymentPlan2/paymentPlan3
  paymentPlans?: SelectedPaymentPlan[]
  // Legacy fields kept for backward compat
  payment1: string; paymentPlan2: string; paymentPlan3: string
  purchasePrice: string; currentMarketPrice: string; askingPriceResale: string
  marketRate: string; askingPriceRental: string
  paidToDeveloper: string; premiumLoss: string; payableToDeveloper: string
  supplierDate: string; supplierType: string; supplierSubType: string; supplierName: string
  status: string; createdAt: string; updatedAt: string
}

const ID_TO_NAME: Partial<Record<keyof InventoryItem, keyof InventoryItem>> = {
  locationId:               "locationName",
  projectId:                "projectName",
  propertyAssetClassId:     "propertyAssetClassName",
  propertyMasterCategoryId: "propertyMasterCategoryName",
  propertySubCategoryId:    "propertySubCategoryName",
  purposeId:                "purposeName",
  subPurposeId:             "subPurposeName",
  numberOfBedroomsId:       "numberOfBedroomsName",
  balconyId:                "balconyName",
  terraceId:                "terraceName",
  supplierType:             "supplierTypeName",
  supplierSubType:          "supplierSubTypeName",
  additionalRoom1MasterId:  "additionalRoom1MasterName",
  additionalRoom1SubId:     "additionalRoom1SubName",
  additionalRoom2MasterId:  "additionalRoom2MasterName",
  additionalRoom2SubId:     "additionalRoom2SubName",
  additionalRoom3MasterId:  "additionalRoom3MasterName",
  additionalRoom3SubId:     "additionalRoom3SubName",
  additionalRoom4MasterId:  "additionalRoom4MasterName",
  additionalRoom4SubId:     "additionalRoom4SubName",
}

const COLUMNS: { key: keyof InventoryItem; label: string; group: string; minWidth?: string }[] = [
  { key: "unitNumber",               label: "Unit #",          group: "Unit" },
  { key: "locationId",               label: "Location",        group: "Unit",           minWidth: "min-w-[220px]" },
  { key: "projectId",                label: "Project",         group: "Unit",           minWidth: "min-w-[160px]" },
  { key: "unitFloor",                label: "Floor",           group: "Unit" },
  { key: "buaSqFt",                  label: "BUA SqFt",        group: "Unit" },
  { key: "plotSqFt",                 label: "Plot SqFt",       group: "Unit" },
  { key: "furnishedStatus",          label: "Furnished",       group: "Unit" },
  { key: "unitView",                 label: "View",            group: "Unit" },
  { key: "unitInterior",             label: "Interior",        group: "Unit" },
  { key: "unitExterior",             label: "Exterior",        group: "Unit" },
  { key: "unitDesignView",           label: "Design View",     group: "Unit" },
  { key: "propertyAssetClassId",     label: "Asset Class",     group: "Classification" },
  { key: "propertyMasterCategoryId", label: "Master Category", group: "Classification", minWidth: "min-w-[140px]" },
  { key: "propertySubCategoryId",    label: "Sub Category",    group: "Classification" },
  { key: "purposeId",                label: "Purpose",         group: "Classification" },
  { key: "subPurposeId",             label: "Sub Purpose",     group: "Classification" },
  { key: "numberOfBedroomsId",       label: "Bedrooms",        group: "Rooms" },
  { key: "numberOfWashrooms",        label: "Washrooms",       group: "Rooms" },
  { key: "balconyId",                label: "Balcony",         group: "Rooms" },
  { key: "terraceId",                label: "Terrace",         group: "Rooms" },
  { key: "additionalRoom1MasterId",  label: "Room 1",          group: "Rooms" },
  { key: "additionalRoom2MasterId",  label: "Room 2",          group: "Rooms" },
  { key: "additionalRoom3MasterId",  label: "Room 3",          group: "Rooms" },
  { key: "additionalRoom4MasterId",  label: "Room 4",          group: "Rooms" },
  { key: "totalAmount",              label: "Total (AED)",     group: "Financials" },
  { key: "perSqFt",                  label: "Per SqFt",        group: "Financials" },
  { key: "purchasePrice",            label: "Purchase Price",  group: "Financials" },
  { key: "currentMarketPrice",       label: "Market Price",    group: "Financials" },
  { key: "askingPriceResale",        label: "Asking Resale",   group: "Financials" },
  { key: "askingPriceRental",        label: "Asking Rental",   group: "Financials" },
  { key: "marketRate",               label: "Market Rate",     group: "Financials" },
  { key: "paymentPlans",             label: "Payment Plans",   group: "Financials",     minWidth: "min-w-[220px]" },
  { key: "paidToDeveloper",          label: "Paid to Dev",     group: "Financials" },
  { key: "payableToDeveloper",       label: "Payable to Dev",  group: "Financials" },
  { key: "premiumLoss",              label: "Premium/Loss",    group: "Financials" },
  { key: "supplierName",             label: "Supplier",        group: "Supplier",       minWidth: "min-w-[140px]" },
  { key: "supplierType",             label: "Type",            group: "Supplier",       minWidth: "min-w-[160px]" },
  { key: "supplierSubType",          label: "Sub Type",        group: "Supplier",       minWidth: "min-w-[160px]" },
  { key: "supplierDate",             label: "Date",            group: "Supplier" },
  { key: "marketingRights",          label: "Mktg Rights",     group: "Marketing" },
  { key: "customerRemarks",          label: "Remarks",         group: "Marketing",      minWidth: "min-w-[180px]" },
  { key: "status",                   label: "Status",          group: "Meta" },
  { key: "createdAt",                label: "Created",         group: "Meta" },
  { key: "updatedAt",                label: "Updated",         group: "Meta" },
]

const GROUP_COLORS: Record<string, { header: string; pill: string; dot: string }> = {
  Unit:           { header: "bg-emerald-50 text-emerald-700 border-emerald-100",   pill: "bg-emerald-100 text-emerald-700 ring-emerald-200",   dot: "bg-emerald-400" },
  Classification: { header: "bg-blue-50 text-blue-700 border-blue-100",            pill: "bg-blue-100 text-blue-700 ring-blue-200",            dot: "bg-blue-400" },
  Rooms:          { header: "bg-amber-50 text-amber-700 border-amber-100",          pill: "bg-amber-100 text-amber-700 ring-amber-200",          dot: "bg-amber-400" },
  Financials:     { header: "bg-rose-50 text-rose-700 border-rose-100",            pill: "bg-rose-100 text-rose-700 ring-rose-200",            dot: "bg-rose-400" },
  Supplier:       { header: "bg-orange-50 text-orange-700 border-orange-100",      pill: "bg-orange-100 text-orange-700 ring-orange-200",      dot: "bg-orange-400" },
  Marketing:      { header: "bg-teal-50 text-teal-700 border-teal-100",            pill: "bg-teal-100 text-teal-700 ring-teal-200",            dot: "bg-teal-400" },
  Meta:           { header: "bg-slate-50 text-slate-500 border-slate-100",          pill: "bg-slate-100 text-slate-600 ring-slate-200",          dot: "bg-slate-400" },
}

// ─── Payment Plans Cell ───────────────────────────────────────────────────────
function PaymentPlansPill({ plans }: { plans: SelectedPaymentPlan[] }) {
  const [open, setOpen] = useState(false)
  if (!plans || plans.length === 0) return <span className="text-slate-300 select-none">—</span>

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-medium hover:bg-indigo-100 transition"
      >
        <CreditCardIcon />
        {plans.length} plan{plans.length > 1 ? "s" : ""}
        <ChevronDownIcon />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute z-50 top-full mt-1 left-0 bg-white border border-slate-200 rounded-xl shadow-xl min-w-[220px]">
            <div className="px-3 py-2 border-b border-slate-100">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Payment Plans</p>
            </div>
            <div className="p-2 space-y-1">
              {plans.map((p, i) => (
                <div key={i} className="flex items-center justify-between gap-3 px-2 py-1.5 rounded-lg bg-slate-50">
                  <span className="text-xs font-medium text-slate-700 truncate">{p.planName}</span>
                  <span className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                    p.totalPct === 100
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  }`}>
                    {p.totalPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ─── Cell renderer ────────────────────────────────────────────────────────────
function CellValue({ colKey, value, item }: { colKey: keyof InventoryItem; value: any; item: InventoryItem }) {
  // Payment plans — special renderer
  if (colKey === "paymentPlans") {
    return <PaymentPlansPill plans={value as SelectedPaymentPlan[]} />
  }

  const strValue = value as string
  if (!strValue || (typeof strValue === "string" && strValue.trim() === "")) {
    return <span className="text-slate-300 select-none">—</span>
  }

  if (colKey === "status") {
    const isActive = strValue.toLowerCase() === "active"
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
        {strValue.charAt(0).toUpperCase() + strValue.slice(1)}
      </span>
    )
  }

  if (["createdAt", "updatedAt", "supplierDate"].includes(colKey)) {
    const d = new Date(strValue)
    if (!isNaN(d.getTime())) {
      return (
        <span className="text-slate-400 text-xs whitespace-nowrap tabular-nums">
          {d.toLocaleDateString()} {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      )
    }
  }

  const nameField = ID_TO_NAME[colKey]
  if (nameField) {
    const name = item[nameField] as string | undefined
    if (name && name.trim() !== "") {
      const isLong = colKey === "locationId" || colKey === "projectId" || colKey === "supplierName"
      return (
        <span className={`text-slate-700 text-sm leading-snug ${isLong ? "whitespace-normal" : "whitespace-nowrap"}`}>
          {name}
        </span>
      )
    }
    return (
      <span title={strValue} className="font-mono text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
        {strValue.length > 10 ? `${strValue.slice(0, 10)}…` : strValue}
      </span>
    )
  }

  return <span className="text-slate-700 text-sm">{strValue}</span>
}

// ─── Column visibility toggle panel ──────────────────────────────────────────
function ColumnTogglePanel({
  groups,
  visibleGroups,
  onToggle,
  onClose,
}: {
  groups: string[]
  visibleGroups: Set<string>
  onToggle: (g: string) => void
  onClose: () => void
}) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 top-full mt-2 z-50 bg-white border border-gray-200 rounded-2xl shadow-2xl w-72 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <p className="text-sm font-semibold text-gray-800">Column Groups</p>
          <button onClick={onClose} className="h-6 w-6 flex items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 transition">
            <XIcon />
          </button>
        </div>
        <div className="p-3 space-y-1.5">
          {groups.map(g => {
            const colors = GROUP_COLORS[g] ?? GROUP_COLORS.Meta
            const isOn = visibleGroups.has(g)
            return (
              <button
                key={g}
                onClick={() => onToggle(g)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border transition ${
                  isOn ? `${colors.header} border-current/20` : "bg-gray-50 text-gray-400 border-gray-100"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${isOn ? colors.dot : "bg-gray-300"}`} />
                  <span className="text-sm font-medium">{g}</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${isOn ? "bg-white/60" : "bg-gray-200 text-gray-400"}`}>
                  {COLUMNS.filter(c => c.group === g).length} cols
                </span>
              </button>
            )
          })}
        </div>
        <div className="px-4 py-3 border-t border-gray-100 flex gap-2">
          <button
            onClick={() => groups.forEach(g => !visibleGroups.has(g) && onToggle(g))}
            className="flex-1 text-xs py-1.5 rounded-lg bg-gray-900 text-white font-medium hover:bg-gray-700 transition"
          >
            Show All
          </button>
          <button
            onClick={() => groups.forEach(g => visibleGroups.has(g) && onToggle(g))}
            className="flex-1 text-xs py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition"
          >
            Hide All
          </button>
        </div>
      </div>
    </>
  )
}

// ─── Stats bar ────────────────────────────────────────────────────────────────
function StatsBar({ items, total }: { items: InventoryItem[]; total: number }) {
  const active = items.filter(i => i.status === "active").length
  const withPlans = items.filter(i => i.paymentPlans && i.paymentPlans.length > 0).length

  return (
    <div className="flex gap-3 flex-wrap">
      {[
        { label: "Total Records", value: total.toLocaleString(), color: "text-gray-900" },
        { label: "Active", value: active.toString(), color: "text-emerald-600" },
        { label: "Inactive", value: (items.length - active).toString(), color: "text-slate-400" },
        { label: "With Payment Plans", value: withPlans.toString(), color: "text-indigo-600" },
      ].map(stat => (
        <div key={stat.label} className="flex items-center gap-1.5 text-xs">
          <span className={`font-bold text-sm ${stat.color}`}>{stat.value}</span>
          <span className="text-gray-400">{stat.label}</span>
          <span className="text-gray-200 last:hidden">·</span>
        </div>
      ))}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function InventoryPage() {
  const [items,         setItems]        = useState<InventoryItem[]>([])
  const [loading,       setLoading]      = useState(true)
  const [error,         setError]        = useState<string | null>(null)
  const [search,        setSearch]       = useState("")
  const [statusFilter,  setStatusFilter] = useState("")
  const [visibleGroups, setVisible]      = useState<Set<string>>(new Set(Object.keys(GROUP_COLORS)))
  const [page,          setPage]         = useState(1)
  const [total,         setTotal]        = useState(0)
  const [showColPanel,  setShowColPanel] = useState(false)
  const LIMIT = 50

  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editItem,     setEditItem]     = useState<InventoryItem | null>(null)
  const [viewItem,     setViewItem]     = useState<InventoryItem | null>(null)
  const [deleteModal,  setDeleteModal]  = useState({ isOpen: false, id: "", name: "" })
  const [isDeleting,   setIsDeleting]   = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        search, status: statusFilter, page: String(page), limit: String(LIMIT),
      })
      const res  = await fetch(`/api/project-inventory?${params}`)
      const json = await res.json() as {
        success: boolean; error?: string; data?: InventoryItem[]
        total?: number; pagination?: { total?: number }
      }
      if (!json.success) throw new Error(json.error ?? "Unknown error")
      setItems(json.data ?? [])
      setTotal(json.total ?? json.pagination?.total ?? 0)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, page])

  useEffect(() => { fetchData() }, [fetchData])

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/project-inventory/${deleteModal.id}`, { method: "DELETE" })
      if (!res.ok) throw new Error(`Delete failed: ${res.status}`)
      setDeleteModal({ isOpen: false, id: "", name: "" })
      fetchData()
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e))
    } finally {
      setIsDeleting(false)
    }
  }

  const allGroups = [...new Set(COLUMNS.map(c => c.group))]
  const visibleCols = COLUMNS.filter(c => visibleGroups.has(c.group))
  const toggleGroup = (g: string) =>
    setVisible(prev => {
      const next = new Set(prev)
      next.has(g) ? next.delete(g) : next.add(g)
      return next
    })

  const totalPages = Math.ceil(total / LIMIT)

  // ─── Group header row spans ─────────────────────────────────────────────
  const groupSpans: { group: string; span: number }[] = []
  for (const col of visibleCols) {
    const last = groupSpans[groupSpans.length - 1]
    if (last && last.group === col.group) last.span++
    else groupSpans.push({ group: col.group, span: 1 })
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50">
      <Sidebar />

      <div className="flex lg:pl-72 min-h-screen flex-col flex-1 min-w-0 overflow-hidden">

        {/* ── Top header ──────────────────────────────────────────────────── */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">Project Inventory</h1>
              <div className="mt-1">
                <StatsBar items={items} total={total} />
              </div>
            </div>
            <button
              onClick={() => setAddModalOpen(true)}
              className="flex items-center gap-2 bg-gray-900 text-white text-sm px-4 py-2.5 rounded-xl hover:bg-gray-700 transition font-semibold shadow-sm shrink-0"
            >
              <PlusIcon />
              Add Inventory
            </button>
          </div>
        </div>

        {/* ── Filter bar ──────────────────────────────────────────────────── */}
        <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center gap-2 flex-wrap shrink-0">
          {/* Search */}
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
              <SearchIcon />
            </span>
            <input
              type="text"
              placeholder="Search unit, project, location…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl w-64 focus:outline-none focus:ring-2 focus:ring-gray-200 bg-gray-50 placeholder:text-gray-400"
            />
          </div>

          {/* Status filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
              className="appearance-none text-sm border border-gray-200 rounded-xl px-3 pr-8 py-2 focus:outline-none focus:ring-2 focus:ring-gray-200 bg-gray-50 text-gray-700"
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400">
              <ChevronDownIcon />
            </span>
          </div>

          {/* Active filter chips */}
          {(search || statusFilter) && (
            <div className="flex items-center gap-1.5">
              {search && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                  "{search}"
                  <button onClick={() => setSearch("")} className="text-gray-400 hover:text-gray-600">
                    <XIcon />
                  </button>
                </span>
              )}
              {statusFilter && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                  {statusFilter}
                  <button onClick={() => setStatusFilter("")} className="text-gray-400 hover:text-gray-600">
                    <XIcon />
                  </button>
                </span>
              )}
            </div>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Column toggle */}
          <div className="relative">
            <button
              onClick={() => setShowColPanel(o => !o)}
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition font-medium"
            >
              <FilterIcon />
              Columns
              <span className="ml-0.5 bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded-full text-[10px] font-semibold">
                {visibleGroups.size}/{allGroups.length}
              </span>
            </button>
            {showColPanel && (
              <ColumnTogglePanel
                groups={allGroups}
                visibleGroups={visibleGroups}
                onToggle={toggleGroup}
                onClose={() => setShowColPanel(false)}
              />
            )}
          </div>

          {/* Refresh */}
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 transition"
          >
            <RefreshIcon />
            Refresh
          </button>
        </div>

        {/* ── Table ───────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-3">
              <svg className="w-6 h-6 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              <span className="text-sm">Loading inventory…</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <div className="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center">
                <svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-red-500 text-sm font-medium">Error: {error}</p>
              <button onClick={fetchData} className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition">
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 gap-2">
              <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <p className="text-sm font-medium text-gray-500">No records found</p>
              <p className="text-xs text-gray-400">Try adjusting your filters or add a new record</p>
              <button
                onClick={() => setAddModalOpen(true)}
                className="mt-1 flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-gray-900 text-white hover:bg-gray-700 transition font-medium"
              >
                <PlusIcon />
                Add Inventory
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-white">
                {/* Group header row */}
                <tr className="border-b border-gray-100">
                  <th className="px-3 py-1.5 bg-white" rowSpan={2} />
                  {groupSpans.map(({ group, span }) => {
                    const colors = GROUP_COLORS[group] ?? GROUP_COLORS.Meta
                    return (
                      <th
                        key={group}
                        colSpan={span}
                        className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-center border-x border-white ${colors.header}`}
                      >
                        {group}
                      </th>
                    )
                  })}
                </tr>
                {/* Column label row */}
                <tr className="bg-white border-b border-gray-100">
                  {visibleCols.map(col => (
                    <th
                      key={col.key}
                      className={`px-3 py-2 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap ${col.minWidth ?? ""}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((item, ri) => (
                  <tr
                    key={item._id}
                    className={`hover:bg-blue-50/30 transition-colors group ${ri % 2 === 0 ? "bg-white" : "bg-gray-50/40"}`}
                  >
                    {/* Actions */}
                    <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={() => setViewItem(item)}
                          title="View"
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-gray-300 hover:text-slate-600 hover:bg-slate-50 transition opacity-0 group-hover:opacity-100"
                        >
                          <EyeIcon />
                        </button>
                        <button
                          onClick={() => setEditItem(item)}
                          title="Edit"
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition"
                        >
                          <EditIcon />
                        </button>
                        <button
                          onClick={() => setDeleteModal({ isOpen: true, id: item._id, name: item.unitNumber || item._id })}
                          title="Delete"
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>

                    {visibleCols.map(col => (
                      <td
                        key={col.key}
                        className={`px-3 py-2.5 align-top ${
                          col.key === "locationId" || col.key === "projectId" || col.key === "supplierName" || col.key === "customerRemarks"
                            ? "max-w-[240px] break-words"
                            : col.key === "supplierType" || col.key === "supplierSubType"
                            ? "min-w-[160px] max-w-[250px] whitespace-normal break-words"
                            : col.key === "paymentPlans"
                            ? "min-w-[180px]"
                            : "whitespace-nowrap max-w-[250px]"
                        }`}
                      >
                        <CellValue colKey={col.key} value={item[col.key]} item={item} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* ── Pagination ───────────────────────────────────────────────────── */}
        {total > LIMIT && (
          <div className="bg-white border-t border-gray-100 px-6 py-3 flex items-center justify-between text-sm text-gray-500 shrink-0">
            <span className="text-xs text-gray-400">
              Showing {((page - 1) * LIMIT) + 1}–{Math.min(page * LIMIT, total)} of {total.toLocaleString()} records
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page <= 1}
                onClick={() => setPage(1)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-medium disabled:opacity-40 hover:bg-gray-50 transition"
              >
                «
              </button>
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium disabled:opacity-40 hover:bg-gray-50 transition"
              >
                Prev
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let p = i + 1
                  if (totalPages > 5) {
                    if (page <= 3) p = i + 1
                    else if (page >= totalPages - 2) p = totalPages - 4 + i
                    else p = page - 2 + i
                  }
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 rounded-lg text-xs font-medium transition ${
                        page === p
                          ? "bg-gray-900 text-white"
                          : "border border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      {p}
                    </button>
                  )
                })}
              </div>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium disabled:opacity-40 hover:bg-gray-50 transition"
              >
                Next
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(totalPages)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-xs font-medium disabled:opacity-40 hover:bg-gray-50 transition"
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      {addModalOpen && (
        <InventoryModalContainer
          mode="add"
          initialData={null}
          onClose={() => setAddModalOpen(false)}
          onSaved={() => { setAddModalOpen(false); fetchData() }}
        />
      )}

      {editItem && (
        <InventoryModalContainer
          mode="edit"
          initialData={editItem as unknown as Partial<InventoryFormData>}
          onClose={() => setEditItem(null)}
          onSaved={() => { setEditItem(null); fetchData() }}
        />
      )}

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Inventory Record"
        description="Are you sure? This action cannot be undone. The inventory record will be permanently removed."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, id: "", name: "" })}
      />
    </div>
  )
}