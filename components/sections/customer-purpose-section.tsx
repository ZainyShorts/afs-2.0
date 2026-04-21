"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { DeleteConfirmationModal }  from "@/components/delete-confirmation-modal"
import { Button }                  from "@/components/ui/button"
import { Input }                   from "@/components/ui/input"
import { Spinner }                 from "@/components/ui/spinner"
import {
  useInvestorTypes,
  useCustomerPurposes,
  useCustomerSubPurposes,
  InvestorType,
  CustomerPurpose,
  CustomerSubPurpose,
} from "@/hooks/useCustomerPurpose"
import {
  Plus, Search, AlertCircle, ChevronLeft, ChevronRight,
  Pencil, Trash2, Target, Briefcase, GitBranch, X, Loader2, ChevronDown,
} from "lucide-react"

// ─── Debounce ────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = useState<T>(value)
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return d
}

// ─── Shared small components ──────────────────────────────────────
function Cell({ value }: { value?: string }) {
  if (!value) return <span className="text-muted-foreground text-xs">—</span>
  return <span className="text-sm text-foreground">{value}</span>
}

function Badge({ label, color }: { label: string; color: "indigo" | "emerald" | "amber" }) {
  const styles = {
    indigo:  "bg-indigo-50 text-indigo-700 border-indigo-200",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber:   "bg-amber-50 text-amber-700 border-amber-200",
  }
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full border text-xs font-medium ${styles[color]}`}>
      {label}
    </span>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
      <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
      <p className="text-sm text-red-700">{message}</p>
    </div>
  )
}

function EmptyRow({ colSpan, icon: Icon, label }: { colSpan: number; icon: any; label: string }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
            <Icon className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground text-center text-sm">{label}</p>
        </div>
      </td>
    </tr>
  )
}

function LoadingRow({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8 text-center">
        <div className="flex justify-center items-center gap-2">
          <Spinner className="h-4 w-4" />
          <span className="text-muted-foreground text-sm">Loading…</span>
        </div>
      </td>
    </tr>
  )
}

function ActionButtons({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" onClick={onEdit} className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 gap-1">
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>
      <Button variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:bg-red-50 hover:text-red-700 gap-1">
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </Button>
    </div>
  )
}

function Pagination({ page, pages, total, onPrev, onNext }: { page: number; pages: number; total: number; onPrev: () => void; onNext: () => void }) {
  if (pages <= 1) return null
  return (
    <div className="mt-5 flex items-center justify-between">
      <p className="text-sm text-muted-foreground">Page {page} of {pages} ({total} total)</p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={page === 1}><ChevronLeft className="h-4 w-4" /> Previous</Button>
        <Button variant="outline" size="sm" onClick={onNext} disabled={page === pages}>Next <ChevronRight className="h-4 w-4" /></Button>
      </div>
    </div>
  )
}

// ─── Generic Name Modal (for Investor Type) ───────────────────────
function NameModal({
  isOpen, onClose, onSubmit, isLoading, error, mode, initialName, title,
}: {
  isOpen: boolean; onClose: () => void; onSubmit: (name: string) => Promise<void>
  isLoading: boolean; error: string | null; mode: "add" | "edit"
  initialName: string; title: string
}) {
  const [name, setName] = useState(initialName)
  useEffect(() => { if (isOpen) setName(initialName) }, [isOpen, initialName])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await onSubmit(name.trim())
  }

  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-slate-900">{mode === "add" ? `Add ${title}` : `Edit ${title}`}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Name <span className="text-rose-500">*</span></label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Enter ${title} name`} className="h-10 text-sm" autoFocus />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
            <Button type="submit" disabled={isLoading || !name.trim()} className="min-w-[100px] bg-blue-600 hover:bg-blue-700">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "add" ? "Create" : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Customer Purpose Modal ───────────────────────────────────────
function CustomerPurposeModal({
  isOpen, onClose, onSubmit, isLoading, error, mode, initialData, investorTypes,
}: {
  isOpen: boolean; onClose: () => void
  onSubmit: (data: { name: string; investorTypeId: string }) => Promise<void>
  isLoading: boolean; error: string | null; mode: "add" | "edit"
  initialData: { name: string; investorTypeId: string } | null
  investorTypes: InvestorType[]
}) {
  const [name,           setName]           = useState("")
  const [investorTypeId, setInvestorTypeId] = useState("")

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name           ?? "")
      setInvestorTypeId(initialData?.investorTypeId ?? "")
    }
  }, [isOpen, initialData])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !investorTypeId) return
    await onSubmit({ name: name.trim(), investorTypeId })
  }

  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-slate-900">{mode === "add" ? "Add Customer Purpose" : "Edit Customer Purpose"}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Investor Type select */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Investor Type <span className="text-rose-500">*</span></label>
            <div className="relative">
              <select
                value={investorTypeId}
                onChange={(e) => setInvestorTypeId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 pr-9 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400 text-slate-800"
              >
                <option value="">Select investor type</option>
                {investorTypes.map((it) => <option key={it._id} value={it._id}>{it.name}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Name <span className="text-rose-500">*</span></label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter customer purpose name" className="h-10 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
            <Button type="submit" disabled={isLoading || !name.trim() || !investorTypeId} className="min-w-[100px] bg-blue-600 hover:bg-blue-700">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "add" ? "Create" : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Customer Sub Purpose Modal ───────────────────────────────────
function CustomerSubPurposeModal({
  isOpen, onClose, onSubmit, isLoading, error, mode, initialData, investorTypes, onInvestorTypeChange,
}: {
  isOpen: boolean; onClose: () => void
  onSubmit: (data: { name: string; customerPurposeId: string; investorTypeId: string }) => Promise<void>
  isLoading: boolean; error: string | null; mode: "add" | "edit"
  initialData: { name: string; customerPurposeId: string; investorTypeId?: string } | null
  investorTypes: InvestorType[]
  onInvestorTypeChange: (id: string) => Promise<CustomerPurpose[]>
}) {
  const [name,              setName]              = useState("")
  const [investorTypeId,    setInvestorTypeId]    = useState("")
  const [customerPurposeId, setCustomerPurposeId] = useState("")
  const [purposes,          setPurposes]          = useState<CustomerPurpose[]>([])
  const [loadingPurposes,   setLoadingPurposes]   = useState(false)

  useEffect(() => {
    if (isOpen) {
      setName(initialData?.name               ?? "")
      setInvestorTypeId(initialData?.investorTypeId   ?? "")
      setCustomerPurposeId(initialData?.customerPurposeId ?? "")
      setPurposes([])
    }
  }, [isOpen, initialData])

  // When investor type is selected, load purposes
  useEffect(() => {
    if (!investorTypeId) { setPurposes([]); setCustomerPurposeId(""); return }
    setLoadingPurposes(true)
    onInvestorTypeChange(investorTypeId)
      .then((data) => {
        setPurposes(data)
        // If editing and purpose belongs to this investor type, keep it; otherwise reset
        if (initialData?.customerPurposeId && data.find((p) => p._id === initialData.customerPurposeId)) {
          setCustomerPurposeId(initialData.customerPurposeId)
        } else if (initialData?.investorTypeId !== investorTypeId) {
          setCustomerPurposeId("")
        }
      })
      .finally(() => setLoadingPurposes(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [investorTypeId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !customerPurposeId || !investorTypeId) return
    await onSubmit({ name: name.trim(), customerPurposeId, investorTypeId })
  }

  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-bold text-slate-900">{mode === "add" ? "Add Customer Sub Purpose" : "Edit Customer Sub Purpose"}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="h-4 w-4" /></button>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Investor Type */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Investor Type <span className="text-rose-500">*</span></label>
            <div className="relative">
              <select
                value={investorTypeId}
                onChange={(e) => setInvestorTypeId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 pr-9 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400 text-slate-800"
              >
                <option value="">Select investor type</option>
                {investorTypes.map((it) => <option key={it._id} value={it._id}>{it.name}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            </div>
          </div>
          {/* Customer Purpose */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Customer Purpose <span className="text-rose-500">*</span></label>
            <div className="relative">
              <select
                value={customerPurposeId}
                onChange={(e) => setCustomerPurposeId(e.target.value)}
                disabled={!investorTypeId || loadingPurposes}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 pr-9 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-800"
              >
                <option value="">
                  {!investorTypeId ? "Select investor type first" : loadingPurposes ? "Loading…" : purposes.length === 0 ? "No purposes for this type" : "Select customer purpose"}
                </option>
                {purposes.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
              {loadingPurposes
                ? <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 animate-spin" />
                : <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              }
            </div>
          </div>
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Name <span className="text-rose-500">*</span></label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter sub purpose name" className="h-10 text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
            <Button type="submit" disabled={isLoading || !name.trim() || !customerPurposeId || !investorTypeId} className="min-w-[100px] bg-blue-600 hover:bg-blue-700">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "add" ? "Create" : "Save Changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Delete state ─────────────────────────────────────────────────
interface DeleteState { isOpen: boolean; id: string; name: string }
const CLOSED: DeleteState = { isOpen: false, id: "", name: "" }

// ─── Tab config ───────────────────────────────────────────────────
type Tab = "investor-type" | "customer-purpose" | "customer-sub-purpose"
const TABS: { id: Tab; label: string; icon: any; description: string }[] = [
  { id: "investor-type",        label: "Investor Type",        icon: Briefcase,  description: "Top-level investor classification" },
  { id: "customer-purpose",     label: "Customer Purpose",     icon: Target,     description: "Purposes linked to an investor type" },
  { id: "customer-sub-purpose", label: "Customer Sub Purpose", icon: GitBranch,  description: "Sub purposes linked to a customer purpose" },
]

// ══════════════════════════════════════════════════════════════════
//  MAIN SECTION
// ══════════════════════════════════════════════════════════════════
export function CustomerPurposeSection() {
  const [activeTab, setActiveTab] = useState<Tab>("investor-type")

  // ── Investor Type ──────────────────────────────────────────────
  const [itSearch, setItSearch] = useState("")
  const [itPage,   setItPage]   = useState(1)
  const itDebounced = useDebounce(itSearch, 400)

  const [itModal, setItModal] = useState<{ isOpen: boolean; mode: "add" | "edit"; id: string; initialName: string }>
    ({ isOpen: false, mode: "add", id: "", initialName: "" })
  const [itDelete,      setItDelete]      = useState<DeleteState>(CLOSED)
  const [itSubmitting,  setItSubmitting]  = useState(false)
  const [itDeleting,    setItDeleting]    = useState(false)
  const [itSubmitError, setItSubmitError] = useState<string | null>(null)

  const { investorTypes, pagination: itPag, loading: itLoading, error: itError,
    fetchInvestorTypes, fetchAllInvestorTypes, createInvestorType, updateInvestorType, deleteInvestorType,
  } = useInvestorTypes()

  const itFetchRef = useRef(fetchInvestorTypes)
  useEffect(() => { itFetchRef.current = fetchInvestorTypes }, [fetchInvestorTypes])
  useEffect(() => { if (activeTab === "investor-type") itFetchRef.current(itDebounced, itPage, 50) }, [itDebounced, itPage, activeTab])

  // ── Customer Purpose ───────────────────────────────────────────
  const [cpSearch, setCpSearch] = useState("")
  const [cpPage,   setCpPage]   = useState(1)
  const cpDebounced = useDebounce(cpSearch, 400)

  const [allInvestorTypes, setAllInvestorTypes] = useState<InvestorType[]>([])

  const [cpModal, setCpModal] = useState<{ isOpen: boolean; mode: "add" | "edit"; id: string; initialData: { name: string; investorTypeId: string } | null }>
    ({ isOpen: false, mode: "add", id: "", initialData: null })
  const [cpDelete,      setCpDelete]      = useState<DeleteState>(CLOSED)
  const [cpSubmitting,  setCpSubmitting]  = useState(false)
  const [cpDeleting,    setCpDeleting]    = useState(false)
  const [cpSubmitError, setCpSubmitError] = useState<string | null>(null)

  const { customerPurposes, pagination: cpPag, loading: cpLoading, error: cpError,
    fetchCustomerPurposes, fetchAllByInvestorType, createCustomerPurpose, updateCustomerPurpose, deleteCustomerPurpose,
  } = useCustomerPurposes()

  const cpFetchRef = useRef(fetchCustomerPurposes)
  useEffect(() => { cpFetchRef.current = fetchCustomerPurposes }, [fetchCustomerPurposes])
  useEffect(() => { if (activeTab === "customer-purpose") cpFetchRef.current({ search: cpDebounced }, cpPage, 50) }, [cpDebounced, cpPage, activeTab])

  // ── Sub Purpose ────────────────────────────────────────────────
  const [spSearch, setSpSearch] = useState("")
  const [spPage,   setSpPage]   = useState(1)
  const spDebounced = useDebounce(spSearch, 400)

  const [spModal, setSpModal] = useState<{ isOpen: boolean; mode: "add" | "edit"; id: string; initialData: { name: string; customerPurposeId: string; investorTypeId?: string } | null }>
    ({ isOpen: false, mode: "add", id: "", initialData: null })
  const [spDelete,      setSpDelete]      = useState<DeleteState>(CLOSED)
  const [spSubmitting,  setSpSubmitting]  = useState(false)
  const [spDeleting,    setSpDeleting]    = useState(false)
  const [spSubmitError, setSpSubmitError] = useState<string | null>(null)

  const { customerSubPurposes, pagination: spPag, loading: spLoading, error: spError,
    fetchCustomerSubPurposes, createCustomerSubPurpose, updateCustomerSubPurpose, deleteCustomerSubPurpose,
  } = useCustomerSubPurposes()

  const spFetchRef = useRef(fetchCustomerSubPurposes)
  useEffect(() => { spFetchRef.current = fetchCustomerSubPurposes }, [fetchCustomerSubPurposes])
  useEffect(() => { if (activeTab === "customer-sub-purpose") spFetchRef.current({ search: spDebounced }, spPage, 50) }, [spDebounced, spPage, activeTab])

  // Load all investor types when purpose/sub-purpose tabs open
  useEffect(() => {
    if (activeTab === "customer-purpose" || activeTab === "customer-sub-purpose") {
      fetchAllInvestorTypes().then(setAllInvestorTypes)
    }
  }, [activeTab, fetchAllInvestorTypes])

  // ── Investor Type handlers ──────────────────────────────────────
  const openItAdd  = () => { setItSubmitError(null); setItModal({ isOpen: true, mode: "add",  id: "", initialName: "" }) }
  const openItEdit = (it: InvestorType) => { setItSubmitError(null); setItModal({ isOpen: true, mode: "edit", id: it._id, initialName: it.name }) }
  const closeItModal = () => { if (!itSubmitting) { setItModal((m) => ({ ...m, isOpen: false })); setItSubmitError(null) } }

  const handleItSubmit = async (name: string) => {
    setItSubmitting(true); setItSubmitError(null)
    try {
      if (itModal.mode === "edit") await updateInvestorType(itModal.id, name)
      else                         await createInvestorType(name)
      closeItModal()
    } catch (e) { const msg = e instanceof Error ? e.message : "Failed to save"; setItSubmitError(msg); throw e }
    finally { setItSubmitting(false) }
  }

  const handleItDeleteConfirm = async () => {
    setItDeleting(true)
    try { await deleteInvestorType(itDelete.id); setItDelete(CLOSED) }
    catch (e) { console.error(e) }
    finally { setItDeleting(false) }
  }

  // ── Customer Purpose handlers ───────────────────────────────────
  const openCpAdd  = () => { setCpSubmitError(null); setCpModal({ isOpen: true, mode: "add",  id: "", initialData: null }) }
  const openCpEdit = (cp: CustomerPurpose) => {
    setCpSubmitError(null)
    setCpModal({ isOpen: true, mode: "edit", id: cp._id, initialData: { name: cp.name, investorTypeId: cp.investorTypeId } })
  }
  const closeCpModal = () => { if (!cpSubmitting) { setCpModal((m) => ({ ...m, isOpen: false })); setCpSubmitError(null) } }

  const handleCpSubmit = async (data: { name: string; investorTypeId: string }) => {
    setCpSubmitting(true); setCpSubmitError(null)
    try {
      if (cpModal.mode === "edit") await updateCustomerPurpose(cpModal.id, data)
      else                          await createCustomerPurpose(data)
      closeCpModal()
      cpFetchRef.current({ search: cpDebounced }, cpPage, 50)
    } catch (e) { const msg = e instanceof Error ? e.message : "Failed to save"; setCpSubmitError(msg); throw e }
    finally { setCpSubmitting(false) }
  }

  const handleCpDeleteConfirm = async () => {
    setCpDeleting(true)
    try { await deleteCustomerPurpose(cpDelete.id); setCpDelete(CLOSED) }
    catch (e) { console.error(e) }
    finally { setCpDeleting(false) }
  }

  // ── Sub Purpose handlers ────────────────────────────────────────
  const openSpAdd  = () => { setSpSubmitError(null); setSpModal({ isOpen: true, mode: "add",  id: "", initialData: null }) }
  const openSpEdit = (sp: CustomerSubPurpose) => {
    setSpSubmitError(null)
    setSpModal({ isOpen: true, mode: "edit", id: sp._id, initialData: { name: sp.name, customerPurposeId: sp.customerPurposeId, investorTypeId: sp.investorTypeId } })
  }
  const closeSpModal = () => { if (!spSubmitting) { setSpModal((m) => ({ ...m, isOpen: false })); setSpSubmitError(null) } }

  const handleSpSubmit = async (data: { name: string; customerPurposeId: string; investorTypeId: string }) => {
    setSpSubmitting(true); setSpSubmitError(null)
    try {
      if (spModal.mode === "edit") await updateCustomerSubPurpose(spModal.id, data)
      else                          await createCustomerSubPurpose(data)
      closeSpModal()
      spFetchRef.current({ search: spDebounced }, spPage, 50)
    } catch (e) { const msg = e instanceof Error ? e.message : "Failed to save"; setSpSubmitError(msg); throw e }
    finally { setSpSubmitting(false) }
  }

  const handleSpDeleteConfirm = async () => {
    setSpDeleting(true)
    try { await deleteCustomerSubPurpose(spDelete.id); setSpDelete(CLOSED) }
    catch (e) { console.error(e) }
    finally { setSpDeleting(false) }
  }

  const handleInvestorTypeChangeForSp = useCallback((id: string) => fetchAllByInvestorType(id), [fetchAllByInvestorType])

  const activeTabMeta = TABS.find((t) => t.id === activeTab)!

  return (
    <>
      {/* ── Hierarchy breadcrumb ──────────────────────────────────── */}
      <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1.5 font-medium text-foreground"><Briefcase className="h-3.5 w-3.5 text-indigo-500" /> Investor Type</span>
        <ChevronRight className="h-4 w-4" />
        <span className="flex items-center gap-1.5 font-medium text-foreground"><Target className="h-3.5 w-3.5 text-emerald-500" /> Customer Purpose</span>
        <ChevronRight className="h-4 w-4" />
        <span className="flex items-center gap-1.5 font-medium text-foreground"><GitBranch className="h-3.5 w-3.5 text-amber-500" /> Customer Sub Purpose</span>
      </div>

      {/* ── Tab bar ───────────────────────────────────────────────── */}
      <div className="mb-6 flex gap-1 p-1 bg-white border border-border rounded-xl w-fit shadow-sm">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}>
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      {/* ── Section header ────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <activeTabMeta.icon className="h-5 w-5 text-muted-foreground" />
            {activeTabMeta.label}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{activeTabMeta.description}</p>
        </div>
        <Button onClick={activeTab === "investor-type" ? openItAdd : activeTab === "customer-purpose" ? openCpAdd : openSpAdd}
          className="flex items-center gap-2 shadow-sm">
          <Plus className="h-4 w-4" /> Add {activeTabMeta.label}
        </Button>
      </div>

      {/* ════════════════ TAB 1 — INVESTOR TYPE ═════════════════════ */}
      {activeTab === "investor-type" && (
        <>
          {itError && <ErrorBanner message={itError} />}
          <div className="mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search investor types…" value={itSearch} onChange={(e) => { setItSearch(e.target.value); setItPage(1) }} className="pl-10 bg-white" />
            </div>
            <div className="text-sm text-muted-foreground">
              {itLoading ? <span className="flex items-center gap-2"><Spinner className="h-4 w-4" /> Loading…</span>
                : <><span className="font-medium text-foreground">{itPag.total}</span> {itPag.total === 1 ? "entry" : "entries"} found</>}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {itLoading ? <LoadingRow colSpan={4} />
                  : investorTypes.length === 0 ? <EmptyRow colSpan={4} icon={Briefcase} label='No investor types found. Click "Add Investor Type" to create one.' />
                  : investorTypes.map((it, idx) => (
                    <tr key={it._id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">{(itPage - 1) * 50 + idx + 1}</td>
                      <td className="px-4 py-3.5 font-medium">
                        <div className="flex items-center gap-2">
                          <Badge label="Investor Type" color="indigo" />
                          <Cell value={it.name} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><Cell value={new Date(it.createdAt).toLocaleDateString()} /></td>
                      <td className="px-4 py-3.5">
                        <ActionButtons onEdit={() => openItEdit(it)} onDelete={() => setItDelete({ isOpen: true, id: it._id, name: it.name })} />
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
          <Pagination page={itPage} pages={itPag.pages} total={itPag.total}
            onPrev={() => setItPage((p) => Math.max(1, p - 1))} onNext={() => setItPage((p) => Math.min(itPag.pages, p + 1))} />
        </>
      )}

      {/* ════════════════ TAB 2 — CUSTOMER PURPOSE ══════════════════ */}
      {activeTab === "customer-purpose" && (
        <>
          {cpError && <ErrorBanner message={cpError} />}
          <div className="mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search customer purposes…" value={cpSearch} onChange={(e) => { setCpSearch(e.target.value); setCpPage(1) }} className="pl-10 bg-white" />
            </div>
            <div className="text-sm text-muted-foreground">
              {cpLoading ? <span className="flex items-center gap-2"><Spinner className="h-4 w-4" /> Loading…</span>
                : <><span className="font-medium text-foreground">{cpPag.total}</span> {cpPag.total === 1 ? "entry" : "entries"} found</>}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Investor Type</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cpLoading ? <LoadingRow colSpan={5} />
                  : customerPurposes.length === 0 ? <EmptyRow colSpan={5} icon={Target} label='No customer purposes found. Click "Add Customer Purpose" to create one.' />
                  : customerPurposes.map((cp, idx) => (
                    <tr key={cp._id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">{(cpPage - 1) * 50 + idx + 1}</td>
                      <td className="px-4 py-3.5 font-medium">
                        <div className="flex items-center gap-2">
                          <Badge label="Purpose" color="emerald" />
                          <Cell value={cp.name} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {cp.investorTypeName ? <Badge label={cp.investorTypeName} color="indigo" /> : <span className="text-muted-foreground text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3.5"><Cell value={new Date(cp.createdAt).toLocaleDateString()} /></td>
                      <td className="px-4 py-3.5">
                        <ActionButtons onEdit={() => openCpEdit(cp)} onDelete={() => setCpDelete({ isOpen: true, id: cp._id, name: cp.name })} />
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
          <Pagination page={cpPage} pages={cpPag.pages} total={cpPag.total}
            onPrev={() => setCpPage((p) => Math.max(1, p - 1))} onNext={() => setCpPage((p) => Math.min(cpPag.pages, p + 1))} />
        </>
      )}

      {/* ════════════════ TAB 3 — CUSTOMER SUB PURPOSE ══════════════ */}
      {activeTab === "customer-sub-purpose" && (
        <>
          {spError && <ErrorBanner message={spError} />}
          <div className="mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search sub purposes…" value={spSearch} onChange={(e) => { setSpSearch(e.target.value); setSpPage(1) }} className="pl-10 bg-white" />
            </div>
            <div className="text-sm text-muted-foreground">
              {spLoading ? <span className="flex items-center gap-2"><Spinner className="h-4 w-4" /> Loading…</span>
                : <><span className="font-medium text-foreground">{spPag.total}</span> {spPag.total === 1 ? "entry" : "entries"} found</>}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Customer Purpose</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Investor Type</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {spLoading ? <LoadingRow colSpan={6} />
                  : customerSubPurposes.length === 0 ? <EmptyRow colSpan={6} icon={GitBranch} label='No customer sub purposes found. Click "Add Customer Sub Purpose" to create one.' />
                  : customerSubPurposes.map((sp, idx) => (
                    <tr key={sp._id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3.5 text-sm text-muted-foreground">{(spPage - 1) * 50 + idx + 1}</td>
                      <td className="px-4 py-3.5 font-medium">
                        <div className="flex items-center gap-2">
                          <Badge label="Sub Purpose" color="amber" />
                          <Cell value={sp.name} />
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {sp.customerPurposeName ? <Badge label={sp.customerPurposeName} color="emerald" /> : <span className="text-muted-foreground text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3.5">
                        {sp.investorTypeName ? <Badge label={sp.investorTypeName} color="indigo" /> : <span className="text-muted-foreground text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3.5"><Cell value={new Date(sp.createdAt).toLocaleDateString()} /></td>
                      <td className="px-4 py-3.5">
                        <ActionButtons onEdit={() => openSpEdit(sp)} onDelete={() => setSpDelete({ isOpen: true, id: sp._id, name: sp.name })} />
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
          <Pagination page={spPage} pages={spPag.pages} total={spPag.total}
            onPrev={() => setSpPage((p) => Math.max(1, p - 1))} onNext={() => setSpPage((p) => Math.min(spPag.pages, p + 1))} />
        </>
      )}

      {/* ══ Modals ═══════════════════════════════════════════════════ */}

      {/* Investor Type */}
      <NameModal
        key={itModal.mode === "edit" ? `it-edit-${itModal.id}` : "it-add"}
        isOpen={itModal.isOpen} onClose={closeItModal} onSubmit={handleItSubmit}
        isLoading={itSubmitting} error={itSubmitError} mode={itModal.mode}
        initialName={itModal.initialName} title="Investor Type"
      />

      {/* Customer Purpose */}
      <CustomerPurposeModal
        key={cpModal.mode === "edit" ? `cp-edit-${cpModal.id}` : "cp-add"}
        isOpen={cpModal.isOpen} onClose={closeCpModal} onSubmit={handleCpSubmit}
        isLoading={cpSubmitting} error={cpSubmitError} mode={cpModal.mode}
        initialData={cpModal.initialData} investorTypes={allInvestorTypes}
      />

      {/* Customer Sub Purpose */}
      <CustomerSubPurposeModal
        key={spModal.mode === "edit" ? `sp-edit-${spModal.id}` : "sp-add"}
        isOpen={spModal.isOpen} onClose={closeSpModal} onSubmit={handleSpSubmit}
        isLoading={spSubmitting} error={spSubmitError} mode={spModal.mode}
        initialData={spModal.initialData} investorTypes={allInvestorTypes}
        onInvestorTypeChange={handleInvestorTypeChangeForSp}
      />

      {/* Delete — Investor Type */}
      <DeleteConfirmationModal
        isOpen={itDelete.isOpen} title="Delete Investor Type?"
        description={`Are you sure you want to delete "${itDelete.name}"? This cannot be undone.`}
        isLoading={itDeleting} onConfirm={handleItDeleteConfirm} onCancel={() => setItDelete(CLOSED)}
      />

      {/* Delete — Customer Purpose */}
      <DeleteConfirmationModal
        isOpen={cpDelete.isOpen} title="Delete Customer Purpose?"
        description={`Are you sure you want to delete "${cpDelete.name}"? This cannot be undone.`}
        isLoading={cpDeleting} onConfirm={handleCpDeleteConfirm} onCancel={() => setCpDelete(CLOSED)}
      />

      {/* Delete — Customer Sub Purpose */}
      <DeleteConfirmationModal
        isOpen={spDelete.isOpen} title="Delete Customer Sub Purpose?"
        description={`Are you sure you want to delete "${spDelete.name}"? This cannot be undone.`}
        isLoading={spDeleting} onConfirm={handleSpDeleteConfirm} onCancel={() => setSpDelete(CLOSED)}
      />
    </>
  )
}