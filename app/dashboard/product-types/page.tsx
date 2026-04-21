"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Sidebar }                  from "@/components/sidebar"
import { DeleteConfirmationModal }  from "@/components/delete-confirmation-modal"
import { NameModal }                from "@/components/product-type/name-modal"
import { MasterCategoryModal }      from "@/components/product-type/master-category-modal"
import { SubCategoryModal }         from "@/components/product-type/sub-category-modal"
import { Button }                  from "@/components/ui/button"
import { Input }                   from "@/components/ui/input"
import { Spinner }                 from "@/components/ui/spinner"
import {
  Plus,
  Search,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Layers,
  Tag,
  GitBranch,
} from "lucide-react"
import {
  useAssetClasses,
  useMasterCategories,
  useSubCategories,
  AssetClass,
  MasterCategory,
  SubCategory,
} from "@/hooks/useProductType"

// ─── Debounce ────────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = useState<T>(value)
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return d
}

// ─── Small shared components ─────────────────────────────────────
function Cell({ value }: { value?: string }) {
  if (!value) return <span className="text-muted-foreground text-xs">—</span>
  return <span className="text-sm text-foreground">{value}</span>
}

function Badge({ label, color }: { label: string; color: "blue" | "violet" | "teal" }) {
  const styles = {
    blue:   "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
    teal:   "bg-teal-50 text-teal-700 border-teal-200",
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

function ActionButtons({
  onEdit,
  onDelete,
}: {
  onEdit:   () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost" size="sm"
        onClick={onEdit}
        className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 gap-1"
      >
        <Pencil className="h-3.5 w-3.5" /> Edit
      </Button>
      <Button
        variant="ghost" size="sm"
        onClick={onDelete}
        className="text-red-600 hover:bg-red-50 hover:text-red-700 gap-1"
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete
      </Button>
    </div>
  )
}

function Pagination({
  page,
  pages,
  total,
  onPrev,
  onNext,
}: {
  page:   number
  pages:  number
  total:  number
  onPrev: () => void
  onNext: () => void
}) {
  if (pages <= 1) return null
  return (
    <div className="mt-5 flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {pages} ({total} total)
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={page === 1}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        <Button variant="outline" size="sm" onClick={onNext} disabled={page === pages}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

// ─── Tab config ───────────────────────────────────────────────────
type Tab = "asset-class" | "master-category" | "sub-category"

const TABS: { id: Tab; label: string; icon: any; description: string }[] = [
  {
    id:          "asset-class",
    label:       "Property Asset Class",
    icon:        Layers,
    description: "Top-level classification of property types",
  },
  {
    id:          "master-category",
    label:       "Property Master Category",
    icon:        Tag,
    description: "Categories grouped under an asset class",
  },
  {
    id:          "sub-category",
    label:       "Property Sub Category",
    icon:        GitBranch,
    description: "Sub-categories linked to a master category",
  },
]

// ─── Delete modal state shape ─────────────────────────────────────
interface DeleteState {
  isOpen: boolean
  id:     string
  name:   string
}
const CLOSED_DELETE: DeleteState = { isOpen: false, id: "", name: "" }

// ══════════════════════════════════════════════════════════════════
//  PAGE
// ══════════════════════════════════════════════════════════════════
export default function ProductTypePage() {
  const [currentPage, setCurrentPage] = useState("product-type")
  const [activeTab,   setActiveTab]   = useState<Tab>("asset-class")

  // ── Asset Class state ──────────────────────────────────────────
  const [acSearch, setAcSearch] = useState("")
  const [acPage,   setAcPage]   = useState(1)
  const acDebounced = useDebounce(acSearch, 400)

  const [acModal, setAcModal] = useState<{
    isOpen: boolean; mode: "add" | "edit"; id: string; initialName: string
  }>({ isOpen: false, mode: "add", id: "", initialName: "" })
  const [acDelete,      setAcDelete]      = useState<DeleteState>(CLOSED_DELETE)
  const [acSubmitting,  setAcSubmitting]  = useState(false)
  const [acDeleting,    setAcDeleting]    = useState(false)
  const [acSubmitError, setAcSubmitError] = useState<string | null>(null)

  const {
    assetClasses,
    pagination: acPag,
    loading: acLoading,
    error: acError,
    fetchAssetClasses,
    fetchAllAssetClasses,
    createAssetClass,
    updateAssetClass,
    deleteAssetClass,
  } = useAssetClasses()

  const acFetchRef = useRef(fetchAssetClasses)
  useEffect(() => { acFetchRef.current = fetchAssetClasses }, [fetchAssetClasses])
  useEffect(() => {
    if (activeTab === "asset-class") acFetchRef.current(acDebounced, acPage, 50)
  }, [acDebounced, acPage, activeTab])

  // ── Master Category state ──────────────────────────────────────
  const [mcSearch, setMcSearch] = useState("")
  const [mcPage,   setMcPage]   = useState(1)
  const mcDebounced = useDebounce(mcSearch, 400)

  // Full list for dropdowns
  const [allAssetClasses, setAllAssetClasses] = useState<AssetClass[]>([])

  const [mcModal, setMcModal] = useState<{
    isOpen: boolean
    mode:   "add" | "edit"
    id:     string
    initialData: { name: string; assetClassId: string } | null
  }>({ isOpen: false, mode: "add", id: "", initialData: null })
  const [mcDelete,      setMcDelete]      = useState<DeleteState>(CLOSED_DELETE)
  const [mcSubmitting,  setMcSubmitting]  = useState(false)
  const [mcDeleting,    setMcDeleting]    = useState(false)
  const [mcSubmitError, setMcSubmitError] = useState<string | null>(null)

  const {
    masterCategories,
    pagination: mcPag,
    loading: mcLoading,
    error: mcError,
    fetchMasterCategories,
    fetchAllByAssetClass,
    createMasterCategory,
    updateMasterCategory,
    deleteMasterCategory,
  } = useMasterCategories()

  const mcFetchRef = useRef(fetchMasterCategories)
  useEffect(() => { mcFetchRef.current = fetchMasterCategories }, [fetchMasterCategories])
  useEffect(() => {
    if (activeTab === "master-category") mcFetchRef.current({ search: mcDebounced }, mcPage, 50)
  }, [mcDebounced, mcPage, activeTab])

  // Load all asset classes whenever master-category or sub-category tab is opened
  useEffect(() => {
    if (activeTab === "master-category" || activeTab === "sub-category") {
      fetchAllAssetClasses().then(setAllAssetClasses)
    }
  }, [activeTab, fetchAllAssetClasses])

  // ── Sub Category state ─────────────────────────────────────────
  const [scSearch, setScSearch] = useState("")
  const [scPage,   setScPage]   = useState(1)
  const scDebounced = useDebounce(scSearch, 400)

  const [scModal, setScModal] = useState<{
    isOpen: boolean
    mode:   "add" | "edit"
    id:     string
    initialData: { name: string; masterCategoryId: string; assetClassId?: string } | null
  }>({ isOpen: false, mode: "add", id: "", initialData: null })
  const [scDelete,      setScDelete]      = useState<DeleteState>(CLOSED_DELETE)
  const [scSubmitting,  setScSubmitting]  = useState(false)
  const [scDeleting,    setScDeleting]    = useState(false)
  const [scSubmitError, setScSubmitError] = useState<string | null>(null)

  const {
    subCategories,
    pagination: scPag,
    loading: scLoading,
    error: scError,
    fetchSubCategories,
    createSubCategory,
    updateSubCategory,
    deleteSubCategory,
  } = useSubCategories()

  const scFetchRef = useRef(fetchSubCategories)
  useEffect(() => { scFetchRef.current = fetchSubCategories }, [fetchSubCategories])
  useEffect(() => {
    if (activeTab === "sub-category") scFetchRef.current({ search: scDebounced }, scPage, 50)
  }, [scDebounced, scPage, activeTab])

  // ══════════════════════════════════════════════════════════════
  //  ASSET CLASS HANDLERS
  // ══════════════════════════════════════════════════════════════
  const openAcAdd  = () => { setAcSubmitError(null); setAcModal({ isOpen: true, mode: "add",  id: "",   initialName: "" }) }
  const openAcEdit = (ac: AssetClass) => {
    setAcSubmitError(null)
    setAcModal({ isOpen: true, mode: "edit", id: ac._id, initialName: ac.name })
  }
  const closeAcModal = () => { if (!acSubmitting) { setAcModal((m) => ({ ...m, isOpen: false })); setAcSubmitError(null) } }

  const handleAcSubmit = async (name: string) => {
    setAcSubmitting(true)
    setAcSubmitError(null)
    try {
      if (acModal.mode === "edit") await updateAssetClass(acModal.id, name)
      else                         await createAssetClass(name)
      closeAcModal()
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save"
      setAcSubmitError(msg)
      throw e
    } finally {
      setAcSubmitting(false)
    }
  }

  const handleAcDeleteConfirm = async () => {
    setAcDeleting(true)
    try {
      await deleteAssetClass(acDelete.id)
      setAcDelete(CLOSED_DELETE)
    } catch (e) { console.error(e) }
    finally     { setAcDeleting(false) }
  }

  // ══════════════════════════════════════════════════════════════
  //  MASTER CATEGORY HANDLERS
  // ══════════════════════════════════════════════════════════════
  const openMcAdd  = () => { setMcSubmitError(null); setMcModal({ isOpen: true, mode: "add",  id: "",    initialData: null }) }
  const openMcEdit = (mc: MasterCategory) => {
    setMcSubmitError(null)
    setMcModal({ isOpen: true, mode: "edit", id: mc._id, initialData: { name: mc.name, assetClassId: mc.assetClassId } })
  }
  const closeMcModal = () => { if (!mcSubmitting) { setMcModal((m) => ({ ...m, isOpen: false })); setMcSubmitError(null) } }

  const handleMcSubmit = async (data: { name: string; assetClassId: string }) => {
    setMcSubmitting(true)
    setMcSubmitError(null)
    try {
      if (mcModal.mode === "edit") await updateMasterCategory(mcModal.id, data)
      else                          await createMasterCategory(data)
      closeMcModal()
      // Refresh so assetClassName is shown
      mcFetchRef.current({ search: mcDebounced }, mcPage, 50)
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save"
      setMcSubmitError(msg)
      throw e
    } finally {
      setMcSubmitting(false)
    }
  }

  const handleMcDeleteConfirm = async () => {
    setMcDeleting(true)
    try {
      await deleteMasterCategory(mcDelete.id)
      setMcDelete(CLOSED_DELETE)
    } catch (e) { console.error(e) }
    finally     { setMcDeleting(false) }
  }

  // ══════════════════════════════════════════════════════════════
  //  SUB CATEGORY HANDLERS
  // ══════════════════════════════════════════════════════════════
  const openScAdd  = () => { setScSubmitError(null); setScModal({ isOpen: true, mode: "add",  id: "",    initialData: null }) }
  const openScEdit = (sc: SubCategory) => {
    setScSubmitError(null)
    setScModal({
      isOpen:      true,
      mode:        "edit",
      id:          sc._id,
      initialData: { name: sc.name, masterCategoryId: sc.masterCategoryId, assetClassId: sc.assetClassId },
    })
  }
  const closeScModal = () => { if (!scSubmitting) { setScModal((m) => ({ ...m, isOpen: false })); setScSubmitError(null) } }

  const handleScSubmit = async (data: { name: string; masterCategoryId: string }) => {
    setScSubmitting(true)
    setScSubmitError(null)
    try {
      if (scModal.mode === "edit") await updateSubCategory(scModal.id, data)
      else                          await createSubCategory(data)
      closeScModal()
      scFetchRef.current({ search: scDebounced }, scPage, 50)
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to save"
      setScSubmitError(msg)
      throw e
    } finally {
      setScSubmitting(false)
    }
  }

  const handleScDeleteConfirm = async () => {
    setScDeleting(true)
    try {
      await deleteSubCategory(scDelete.id)
      setScDelete(CLOSED_DELETE)
    } catch (e) { console.error(e) }
    finally     { setScDeleting(false) }
  }

  // ── Master categories for sub-category dropdown (cascading) ───
  const handleAssetClassChangeForSc = useCallback(
    (acId: string) => fetchAllByAssetClass(acId),
    [fetchAllByAssetClass]
  )

  // ══════════════════════════════════════════════════════════════
  //  RENDER
  // ══════════════════════════════════════════════════════════════
  const activeTabMeta = TABS.find((t) => t.id === activeTab)!

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8">

          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Product Type</h1>
            <p className="text-muted-foreground mt-1">
              Manage asset classes, master categories, and sub categories
            </p>
          </div>

          {/* ── Hierarchy breadcrumb ─────────────────────────────── */}
          <div className="mb-6 flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <Layers className="h-3.5 w-3.5 text-blue-500" /> Property Asset Class
            </span>
            <ChevronRight className="h-4 w-4" />
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <Tag className="h-3.5 w-3.5 text-violet-500" /> Master Category
            </span>
            <ChevronRight className="h-4 w-4" />
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <GitBranch className="h-3.5 w-3.5 text-teal-500" /> Sub Category
            </span>
          </div>

          {/* ── Tab bar ──────────────────────────────────────────── */}
          <div className="mb-6 flex gap-1 p-1 bg-white border border-border rounded-xl w-fit shadow-sm">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* ── Section header ───────────────────────────────────── */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <activeTabMeta.icon className="h-5 w-5 text-muted-foreground" />
                {activeTabMeta.label}
              </h2>
              <p className="text-sm text-muted-foreground mt-0.5">{activeTabMeta.description}</p>
            </div>
            <Button
              onClick={
                activeTab === "asset-class"     ? openAcAdd
                : activeTab === "master-category" ? openMcAdd
                : openScAdd
              }
              className="flex items-center gap-2 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add {activeTabMeta.label}
            </Button>
          </div>

          {/* ════════════════════════════════════════════════════════
               TAB 1 — ASSET CLASS
          ═══════════════════════════════════════════════════════ */}
          {activeTab === "asset-class" && (
            <>
              {acError && <ErrorBanner message={acError} />}

              {/* Search + count */}
              <div className="mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search asset classes…"
                    value={acSearch}
                    onChange={(e) => { setAcSearch(e.target.value); setAcPage(1) }}
                    className="pl-10 bg-white"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  {acLoading
                    ? <span className="flex items-center gap-2"><Spinner className="h-4 w-4" /> Loading…</span>
                    : <><span className="font-medium text-foreground">{acPag.total}</span> {acPag.total === 1 ? "entry" : "entries"} found</>
                  }
                </div>
              </div>

              {/* Table */}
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
                    {acLoading ? (
                      <LoadingRow colSpan={4} />
                    ) : assetClasses.length === 0 ? (
                      <EmptyRow colSpan={4} icon={Layers} label='No asset classes found. Click "Add Property Asset Class" to create one.' />
                    ) : (
                      assetClasses.map((ac, idx) => (
                        <tr key={ac._id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3.5 text-sm text-muted-foreground">
                            {(acPage - 1) * 50 + idx + 1}
                          </td>
                          <td className="px-4 py-3.5 font-medium">
                            <div className="flex items-center gap-2">
                              <Badge label="Asset Class" color="blue" />
                              <Cell value={ac.name} />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <Cell value={new Date(ac.createdAt).toLocaleDateString()} />
                          </td>
                          <td className="px-4 py-3.5">
                            <ActionButtons
                              onEdit={()   => openAcEdit(ac)}
                              onDelete={() => setAcDelete({ isOpen: true, id: ac._id, name: ac.name })}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={acPage} pages={acPag.pages} total={acPag.total}
                onPrev={() => setAcPage((p) => Math.max(1, p - 1))}
                onNext={() => setAcPage((p) => Math.min(acPag.pages, p + 1))}
              />
            </>
          )}

          {/* ════════════════════════════════════════════════════════
               TAB 2 — MASTER CATEGORY
          ═══════════════════════════════════════════════════════ */}
          {activeTab === "master-category" && (
            <>
              {mcError && <ErrorBanner message={mcError} />}

              <div className="mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search master categories…"
                    value={mcSearch}
                    onChange={(e) => { setMcSearch(e.target.value); setMcPage(1) }}
                    className="pl-10 bg-white"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  {mcLoading
                    ? <span className="flex items-center gap-2"><Spinner className="h-4 w-4" /> Loading…</span>
                    : <><span className="font-medium text-foreground">{mcPag.total}</span> {mcPag.total === 1 ? "entry" : "entries"} found</>
                  }
                </div>
              </div>

              <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Property Asset Class</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {mcLoading ? (
                      <LoadingRow colSpan={5} />
                    ) : masterCategories.length === 0 ? (
                      <EmptyRow colSpan={5} icon={Tag} label='No master categories found. Click "Add Property Master Category" to create one.' />
                    ) : (
                      masterCategories.map((mc, idx) => (
                        <tr key={mc._id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3.5 text-sm text-muted-foreground">
                            {(mcPage - 1) * 50 + idx + 1}
                          </td>
                          <td className="px-4 py-3.5 font-medium">
                            <div className="flex items-center gap-2">
                              <Badge label="Master Cat." color="violet" />
                              <Cell value={mc.name} />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            {mc.assetClassName
                              ? <Badge label={mc.assetClassName} color="blue" />
                              : <span className="text-muted-foreground text-xs">—</span>
                            }
                          </td>
                          <td className="px-4 py-3.5">
                            <Cell value={new Date(mc.createdAt).toLocaleDateString()} />
                          </td>
                          <td className="px-4 py-3.5">
                            <ActionButtons
                              onEdit={()   => openMcEdit(mc)}
                              onDelete={() => setMcDelete({ isOpen: true, id: mc._id, name: mc.name })}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={mcPage} pages={mcPag.pages} total={mcPag.total}
                onPrev={() => setMcPage((p) => Math.max(1, p - 1))}
                onNext={() => setMcPage((p) => Math.min(mcPag.pages, p + 1))}
              />
            </>
          )}

          {/* ════════════════════════════════════════════════════════
               TAB 3 — SUB CATEGORY
          ═══════════════════════════════════════════════════════ */}
          {activeTab === "sub-category" && (
            <>
              {scError && <ErrorBanner message={scError} />}

              <div className="mb-5 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search sub categories…"
                    value={scSearch}
                    onChange={(e) => { setScSearch(e.target.value); setScPage(1) }}
                    className="pl-10 bg-white"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  {scLoading
                    ? <span className="flex items-center gap-2"><Spinner className="h-4 w-4" /> Loading…</span>
                    : <><span className="font-medium text-foreground">{scPag.total}</span> {scPag.total === 1 ? "entry" : "entries"} found</>
                  }
                </div>
              </div>

              <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">#</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Master Category</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Asset Class</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {scLoading ? (
                      <LoadingRow colSpan={6} />
                    ) : subCategories.length === 0 ? (
                      <EmptyRow colSpan={6} icon={GitBranch} label='No sub categories found. Click "Add Property Sub Category" to create one.' />
                    ) : (
                      subCategories.map((sc, idx) => (
                        <tr key={sc._id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3.5 text-sm text-muted-foreground">
                            {(scPage - 1) * 50 + idx + 1}
                          </td>
                          <td className="px-4 py-3.5 font-medium">
                            <div className="flex items-center gap-2">
                              <Badge label="Sub Cat." color="teal" />
                              <Cell value={sc.name} />
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            {sc.masterCategoryName
                              ? <Badge label={sc.masterCategoryName} color="violet" />
                              : <span className="text-muted-foreground text-xs">—</span>
                            }
                          </td>
                          <td className="px-4 py-3.5">
                            {sc.assetClassName
                              ? <Badge label={sc.assetClassName} color="blue" />
                              : <span className="text-muted-foreground text-xs">—</span>
                            }
                          </td>
                          <td className="px-4 py-3.5">
                            <Cell value={new Date(sc.createdAt).toLocaleDateString()} />
                          </td>
                          <td className="px-4 py-3.5">
                            <ActionButtons
                              onEdit={()   => openScEdit(sc)}
                              onDelete={() => setScDelete({ isOpen: true, id: sc._id, name: sc.name })}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={scPage} pages={scPag.pages} total={scPag.total}
                onPrev={() => setScPage((p) => Math.max(1, p - 1))}
                onNext={() => setScPage((p) => Math.min(scPag.pages, p + 1))}
              />
            </>
          )}
        </div>
      </main>

      {/* ══ Modals ══════════════════════════════════════════════ */}

      {/* Asset Class — add / edit */}
      <NameModal
        key={acModal.mode === "edit" ? `ac-edit-${acModal.id}` : "ac-add"}
        isOpen={acModal.isOpen}
        onClose={closeAcModal}
        onSubmit={handleAcSubmit}
        isLoading={acSubmitting}
        error={acSubmitError}
        mode={acModal.mode}
        initialName={acModal.initialName}
        title="Property Asset Class"
      />

      {/* Master Category — add / edit */}
      <MasterCategoryModal
        key={mcModal.mode === "edit" ? `mc-edit-${mcModal.id}` : "mc-add"}
        isOpen={mcModal.isOpen}
        onClose={closeMcModal}
        onSubmit={handleMcSubmit}
        isLoading={mcSubmitting}
        error={mcSubmitError}
        mode={mcModal.mode}
        initialData={mcModal.initialData}
        assetClasses={allAssetClasses}
      />

      {/* Sub Category — add / edit */}
      <SubCategoryModal
        key={scModal.mode === "edit" ? `sc-edit-${scModal.id}` : "sc-add"}
        isOpen={scModal.isOpen}
        onClose={closeScModal}
        onSubmit={handleScSubmit}
        isLoading={scSubmitting}
        error={scSubmitError}
        mode={scModal.mode}
        initialData={scModal.initialData}
        assetClasses={allAssetClasses}
        onAssetClassChange={handleAssetClassChangeForSc}
      />

      {/* Asset Class — delete */}
      <DeleteConfirmationModal
        isOpen={acDelete.isOpen}
        title="Delete Asset Class?"
        description={`Are you sure you want to delete "${acDelete.name}"? This cannot be undone.`}
        isLoading={acDeleting}
        onConfirm={handleAcDeleteConfirm}
        onCancel={() => setAcDelete(CLOSED_DELETE)}
      />

      {/* Master Category — delete */}
      <DeleteConfirmationModal
        isOpen={mcDelete.isOpen}
        title="Delete Master Category?"
        description={`Are you sure you want to delete "${mcDelete.name}"? This cannot be undone.`}
        isLoading={mcDeleting}
        onConfirm={handleMcDeleteConfirm}
        onCancel={() => setMcDelete(CLOSED_DELETE)}
      />

      {/* Sub Category — delete */}
      <DeleteConfirmationModal
        isOpen={scDelete.isOpen}
        title="Delete Sub Category?"
        description={`Are you sure you want to delete "${scDelete.name}"? This cannot be undone.`}
        isLoading={scDeleting}
        onConfirm={handleScDeleteConfirm}
        onCancel={() => setScDelete(CLOSED_DELETE)}
      />
    </div>
  )
}