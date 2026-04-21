"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Layers, Tag, GitBranch, Search, Plus, Pencil, Trash2 } from "lucide-react"
import { ChevronRight as Chevron } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input  } from "@/components/ui/input"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { NameModal }              from "@/components/product-type/name-modal"
import { MasterCategoryModal }    from "@/components/product-type/master-category-modal"
import { SubCategoryModal }       from "@/components/product-type/sub-category-modal"

import {
  useAssetClasses, useMasterCategories, useSubCategories,
  type AssetClass,
} from "@/hooks/useProductType"

import { useLocalDebounce } from "@/lib/useLocalDebounce"
import {
  Card, Chip, Pagination, ErrorBanner,
  Th, Td, LoadingTr, EmptyTr,
} from "@/components/ui/ui-primitives"

// ─── Types ────────────────────────────────────────────────────────────────────

type ProductTab = "asset-class" | "master-category" | "sub-category"

interface DelState { isOpen: boolean; id: string; name: string }
const CLOSED: DelState = { isOpen: false, id: "", name: "" }

// ─── Tab config ───────────────────────────────────────────────────────────────

const PRODUCT_TABS: { id: ProductTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "asset-class",     label: "Asset Class",     icon: Layers    },
  { id: "master-category", label: "Master Category", icon: Tag       },
  { id: "sub-category",    label: "Sub Category",    icon: GitBranch },
]

// ─── Hierarchy breadcrumb ─────────────────────────────────────────────────────

function HierarchyBreadcrumb() {
  const items = [
    { label: "Asset Class",     Icon: Layers,    color: "text-sky-500"     },
    { label: "Master Category", Icon: Tag,       color: "text-violet-500"  },
    { label: "Sub Category",    Icon: GitBranch, color: "text-emerald-500" },
  ]
  return (
    <div className="flex items-center gap-2 text-xs text-slate-400 mb-5 flex-wrap">
      {items.map(({ label, Icon, color }, i) => (
        <span key={label} className="flex items-center gap-1.5">
          <Icon className={`h-3.5 w-3.5 ${color}`} />
          <span className="font-medium text-slate-600">{label}</span>
          {i < items.length - 1 && <Chevron className="h-3.5 w-3.5 text-slate-300" />}
        </span>
      ))}
    </div>
  )
}

// ─── Tab bar + Add button ─────────────────────────────────────────────────────

function TabControls({
  activeTab,
  onTabChange,
  onAdd,
}: {
  activeTab: ProductTab
  onTabChange: (t: ProductTab) => void
  onAdd: () => void
}) {
  const addLabel = {
    "asset-class":     "Add Asset Class",
    "master-category": "Add Master Category",
    "sub-category":    "Add Sub Category",
  }[activeTab]

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
      <div className="flex gap-1 p-1 bg-white border border-slate-200 rounded-xl shadow-sm w-fit">
        {PRODUCT_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onTabChange(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>
      <Button
        onClick={onAdd}
        className="gap-2 bg-slate-800 hover:bg-slate-700 text-white shadow-sm ml-auto sm:ml-0 rounded-xl"
      >
        <Plus className="h-4 w-4" />{addLabel}
      </Button>
    </div>
  )
}

// ─── Action buttons (shared) ──────────────────────────────────────────────────

function TableActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex gap-1">
      <Button
        variant="ghost" size="sm" onClick={onEdit}
        className="text-slate-600 hover:bg-slate-100 gap-1 h-7 text-xs rounded-lg"
      >
        <Pencil className="h-3 w-3" />Edit
      </Button>
      <Button
        variant="ghost" size="sm" onClick={onDelete}
        className="text-red-500 hover:bg-red-50 gap-1 h-7 text-xs rounded-lg"
      >
        <Trash2 className="h-3 w-3" />Delete
      </Button>
    </div>
  )
}

// ─── ProductTypeSection ───────────────────────────────────────────────────────

export function ProductTypeSection() {
  const [activeTab, setActiveTab] = useState<ProductTab>("asset-class")

  // ── Search & pagination state per tab ────────────────────────────────────
  const [acSearch, setAcSearch] = useState(""); const [acPage, setAcPage] = useState(1)
  const [mcSearch, setMcSearch] = useState(""); const [mcPage, setMcPage] = useState(1)
  const [scSearch, setScSearch] = useState(""); const [scPage, setScPage] = useState(1)

  const acDeb = useLocalDebounce(acSearch, 400)
  const mcDeb = useLocalDebounce(mcSearch, 400)
  const scDeb = useLocalDebounce(scSearch, 400)

  // ── Modal state ───────────────────────────────────────────────────────────
  const [acModal, setAcModal] = useState<{
    isOpen: boolean; mode: "add" | "edit"; id: string; initialName: string
  }>({ isOpen: false, mode: "add", id: "", initialName: "" })

  const [mcModal, setMcModal] = useState<{
    isOpen: boolean; mode: "add" | "edit"; id: string
    initialData: { name: string; assetClassId: string } | null
  }>({ isOpen: false, mode: "add", id: "", initialData: null })

  const [scModal, setScModal] = useState<{
    isOpen: boolean; mode: "add" | "edit"; id: string
    initialData: { name: string; masterCategoryId: string; assetClassId?: string } | null
  }>({ isOpen: false, mode: "add", id: "", initialData: null })

  // ── Delete state ──────────────────────────────────────────────────────────
  const [acDelete, setAcDelete] = useState<DelState>(CLOSED)
  const [mcDelete, setMcDelete] = useState<DelState>(CLOSED)
  const [scDelete, setScDelete] = useState<DelState>(CLOSED)

  // ── Submit / delete loading & error ──────────────────────────────────────
  const [acSub, setAcSub] = useState(false); const [acDel, setAcDel] = useState(false); const [acErr, setAcErr] = useState<string | null>(null)
  const [mcSub, setMcSub] = useState(false); const [mcDel, setMcDel] = useState(false); const [mcErr, setMcErr] = useState<string | null>(null)
  const [scSub, setScSub] = useState(false); const [scDel, setScDel] = useState(false); const [scErr, setScErr] = useState<string | null>(null)

  const [allAC, setAllAC] = useState<AssetClass[]>([])

  // ── Hooks ─────────────────────────────────────────────────────────────────
  const {
    assetClasses,    pagination: acPag, loading: acLoading, error: acError,
    fetchAssetClasses, fetchAllAssetClasses,
    createAssetClass, updateAssetClass, deleteAssetClass,
  } = useAssetClasses()

  const {
    masterCategories, pagination: mcPag, loading: mcLoading, error: mcError,
    fetchMasterCategories, fetchAllByAssetClass,
    createMasterCategory, updateMasterCategory, deleteMasterCategory,
  } = useMasterCategories()

  const {
    subCategories,   pagination: scPag, loading: scLoading, error: scError,
    fetchSubCategories,
    createSubCategory, updateSubCategory, deleteSubCategory,
  } = useSubCategories()

  // Stable refs to avoid stale-closure re-subscriptions
  const acRef = useRef(fetchAssetClasses);   useEffect(() => { acRef.current = fetchAssetClasses },   [fetchAssetClasses])
  const mcRef = useRef(fetchMasterCategories); useEffect(() => { mcRef.current = fetchMasterCategories }, [fetchMasterCategories])
  const scRef = useRef(fetchSubCategories);  useEffect(() => { scRef.current = fetchSubCategories },  [fetchSubCategories])

  // ── Data fetching ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab === "asset-class") acRef.current(acDeb, acPage, 50)
  }, [acDeb, acPage, activeTab])

  useEffect(() => {
    if (activeTab === "master-category") mcRef.current({ search: mcDeb }, mcPage, 50)
  }, [mcDeb, mcPage, activeTab])

  useEffect(() => {
    if (activeTab === "sub-category") scRef.current({ search: scDeb }, scPage, 50)
  }, [scDeb, scPage, activeTab])

  useEffect(() => {
    if (activeTab === "master-category" || activeTab === "sub-category") {
      fetchAllAssetClasses().then(setAllAC)
    }
  }, [activeTab, fetchAllAssetClasses])

  // ── Submit handlers ───────────────────────────────────────────────────────

  const handleAcSubmit = async (name: string) => {
    setAcSub(true); setAcErr(null)
    try {
      if (acModal.mode === "edit") await updateAssetClass(acModal.id, name)
      else                         await createAssetClass(name)
      setAcModal(m => ({ ...m, isOpen: false }))
    } catch (e: any) { setAcErr(e.message); throw e }
    finally { setAcSub(false) }
  }

  const handleMcSubmit = async (d: { name: string; assetClassId: string }) => {
    setMcSub(true); setMcErr(null)
    try {
      if (mcModal.mode === "edit") await updateMasterCategory(mcModal.id, d)
      else                          await createMasterCategory(d)
      setMcModal(m => ({ ...m, isOpen: false }))
      mcRef.current({ search: mcDeb }, mcPage, 50)
    } catch (e: any) { setMcErr(e.message); throw e }
    finally { setMcSub(false) }
  }

  const handleScSubmit = async (d: { name: string; masterCategoryId: string }) => {
    setScSub(true); setScErr(null)
    try {
      if (scModal.mode === "edit") await updateSubCategory(scModal.id, d)
      else                          await createSubCategory(d)
      setScModal(m => ({ ...m, isOpen: false }))
      scRef.current({ search: scDeb }, scPage, 50)
    } catch (e: any) { setScErr(e.message); throw e }
    finally { setScSub(false) }
  }

  // ── Delete handlers ───────────────────────────────────────────────────────

  const handleAcDel = async () => {
    setAcDel(true)
    try   { await deleteAssetClass(acDelete.id); setAcDelete(CLOSED) }
    catch (e) { console.error(e) }
    finally   { setAcDel(false) }
  }

  const handleMcDel = async () => {
    setMcDel(true)
    try   { await deleteMasterCategory(mcDelete.id); setMcDelete(CLOSED) }
    catch (e) { console.error(e) }
    finally   { setMcDel(false) }
  }

  const handleScDel = async () => {
    setScDel(true)
    try   { await deleteSubCategory(scDelete.id); setScDelete(CLOSED) }
    catch (e) { console.error(e) }
    finally   { setScDel(false) }
  }

  // ── Add button dispatcher ─────────────────────────────────────────────────
  const handleAdd = () => {
    if (activeTab === "asset-class")
      setAcModal({ isOpen: true, mode: "add", id: "", initialName: "" })
    else if (activeTab === "master-category")
      setMcModal({ isOpen: true, mode: "add", id: "", initialData: null })
    else
      setScModal({ isOpen: true, mode: "add", id: "", initialData: null })
  }

  // ── Search input (shared across tabs) ────────────────────────────────────
  const currentSearch = activeTab === "asset-class" ? acSearch
    : activeTab === "master-category" ? mcSearch : scSearch

  const handleSearchChange = (v: string) => {
    if (activeTab === "asset-class")     { setAcSearch(v); setAcPage(1) }
    else if (activeTab === "master-category") { setMcSearch(v); setMcPage(1) }
    else                                 { setScSearch(v); setScPage(1) }
  }

  const currentTotal = activeTab === "asset-class" ? acPag.total
    : activeTab === "master-category" ? mcPag.total : scPag.total

  const currentError = acError ?? mcError ?? scError

  const handleScACChange = useCallback(
    (acId: string) => fetchAllByAssetClass(acId),
    [fetchAllByAssetClass]
  )

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <HierarchyBreadcrumb />

      <TabControls
        activeTab={activeTab}
        onTabChange={t => setActiveTab(t)}
        onAdd={handleAdd}
      />

      {currentError && <ErrorBanner message={currentError} />}

      {/* Search bar + total count */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search…"
            value={currentSearch}
            onChange={e => handleSearchChange(e.target.value)}
            className="pl-10 bg-white border-slate-200 rounded-xl"
          />
        </div>
        <p className="text-xs text-slate-400 shrink-0">{currentTotal} total</p>
      </div>

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                {activeTab === "asset-class"     && ["#", "Name", "Created", "Actions"].map(h => <Th key={h}>{h}</Th>)}
                {activeTab === "master-category" && ["#", "Name", "Asset Class", "Created", "Actions"].map(h => <Th key={h}>{h}</Th>)}
                {activeTab === "sub-category"    && ["#", "Name", "Master Category", "Asset Class", "Created", "Actions"].map(h => <Th key={h}>{h}</Th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">

              {/* ── Asset Class rows ── */}
              {activeTab === "asset-class" && (
                acLoading ? <LoadingTr cols={4} /> : assetClasses.length === 0
                  ? <EmptyTr cols={4} icon={Layers} label="No asset classes yet." />
                  : assetClasses.map((ac, i) => (
                    <tr key={ac._id} className="hover:bg-slate-50/60 transition-colors">
                      <Td><span className="text-xs text-slate-400 font-mono">{(acPage - 1) * 50 + i + 1}</span></Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <Chip label="Asset Class" variant="blue" />
                          <span className="text-sm font-medium text-slate-700">{ac.name}</span>
                        </div>
                      </Td>
                      <Td><span className="text-xs text-slate-400">{new Date(ac.createdAt).toLocaleDateString()}</span></Td>
                      <Td>
                        <TableActions
                          onEdit={() => setAcModal({ isOpen: true, mode: "edit", id: ac._id, initialName: ac.name })}
                          onDelete={() => setAcDelete({ isOpen: true, id: ac._id, name: ac.name })}
                        />
                      </Td>
                    </tr>
                  ))
              )}

              {/* ── Master Category rows ── */}
              {activeTab === "master-category" && (
                mcLoading ? <LoadingTr cols={5} /> : masterCategories.length === 0
                  ? <EmptyTr cols={5} icon={Tag} label="No master categories yet." />
                  : masterCategories.map((mc, i) => (
                    <tr key={mc._id} className="hover:bg-slate-50/60 transition-colors">
                      <Td><span className="text-xs text-slate-400 font-mono">{(mcPage - 1) * 50 + i + 1}</span></Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <Chip label="Master Cat." variant="violet" />
                          <span className="text-sm font-medium text-slate-700">{mc.name}</span>
                        </div>
                      </Td>
                      <Td>
                        {mc.assetClassName
                          ? <Chip label={mc.assetClassName} variant="blue" />
                          : <span className="text-xs text-slate-300">—</span>}
                      </Td>
                      <Td><span className="text-xs text-slate-400">{new Date(mc.createdAt).toLocaleDateString()}</span></Td>
                      <Td>
                        <TableActions
                          onEdit={() => setMcModal({ isOpen: true, mode: "edit", id: mc._id, initialData: { name: mc.name, assetClassId: mc.assetClassId } })}
                          onDelete={() => setMcDelete({ isOpen: true, id: mc._id, name: mc.name })}
                        />
                      </Td>
                    </tr>
                  ))
              )}

              {/* ── Sub Category rows ── */}
              {activeTab === "sub-category" && (
                scLoading ? <LoadingTr cols={6} /> : subCategories.length === 0
                  ? <EmptyTr cols={6} icon={GitBranch} label="No sub categories yet." />
                  : subCategories.map((sc, i) => (
                    <tr key={sc._id} className="hover:bg-slate-50/60 transition-colors">
                      <Td><span className="text-xs text-slate-400 font-mono">{(scPage - 1) * 50 + i + 1}</span></Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <Chip label="Sub Cat." variant="teal" />
                          <span className="text-sm font-medium text-slate-700">{sc.name}</span>
                        </div>
                      </Td>
                      <Td>
                        {sc.masterCategoryName
                          ? <Chip label={sc.masterCategoryName} variant="violet" />
                          : <span className="text-xs text-slate-300">—</span>}
                      </Td>
                      <Td>
                        {sc.assetClassName
                          ? <Chip label={sc.assetClassName} variant="blue" />
                          : <span className="text-xs text-slate-300">—</span>}
                      </Td>
                      <Td><span className="text-xs text-slate-400">{new Date(sc.createdAt).toLocaleDateString()}</span></Td>
                      <Td>
                        <TableActions
                          onEdit={() => setScModal({
                            isOpen: true, mode: "edit", id: sc._id,
                            initialData: { name: sc.name, masterCategoryId: sc.masterCategoryId, assetClassId: sc.assetClassId },
                          })}
                          onDelete={() => setScDelete({ isOpen: true, id: sc._id, name: sc.name })}
                        />
                      </Td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Pagination */}
      {activeTab === "asset-class"     && <Pagination page={acPage} pages={acPag.pages} total={acPag.total} onPrev={() => setAcPage(p => Math.max(1, p - 1))} onNext={() => setAcPage(p => Math.min(acPag.pages, p + 1))} />}
      {activeTab === "master-category" && <Pagination page={mcPage} pages={mcPag.pages} total={mcPag.total} onPrev={() => setMcPage(p => Math.max(1, p - 1))} onNext={() => setMcPage(p => Math.min(mcPag.pages, p + 1))} />}
      {activeTab === "sub-category"    && <Pagination page={scPage} pages={scPag.pages} total={scPag.total} onPrev={() => setScPage(p => Math.max(1, p - 1))} onNext={() => setScPage(p => Math.min(scPag.pages, p + 1))} />}

      {/* Modals */}
      <NameModal
        key={acModal.mode === "edit" ? `ace-${acModal.id}` : "ac-add"}
        isOpen={acModal.isOpen}
        onClose={() => setAcModal(m => ({ ...m, isOpen: false }))}
        onSubmit={handleAcSubmit}
        isLoading={acSub} error={acErr}
        mode={acModal.mode} initialName={acModal.initialName}
        title="Property Asset Class"
      />
      <MasterCategoryModal
        key={mcModal.mode === "edit" ? `mce-${mcModal.id}` : "mc-add"}
        isOpen={mcModal.isOpen}
        onClose={() => setMcModal(m => ({ ...m, isOpen: false }))}
        onSubmit={handleMcSubmit}
        isLoading={mcSub} error={mcErr}
        mode={mcModal.mode} initialData={mcModal.initialData}
        assetClasses={allAC}
      />
      <SubCategoryModal
        key={scModal.mode === "edit" ? `sce-${scModal.id}` : "sc-add"}
        isOpen={scModal.isOpen}
        onClose={() => setScModal(m => ({ ...m, isOpen: false }))}
        onSubmit={handleScSubmit}
        isLoading={scSub} error={scErr}
        mode={scModal.mode} initialData={scModal.initialData}
        assetClasses={allAC}
        onAssetClassChange={handleScACChange}
      />

      <DeleteConfirmationModal isOpen={acDelete.isOpen} title="Delete Asset Class?"     description={`Delete "${acDelete.name}"? This cannot be undone.`} isLoading={acDel} onConfirm={handleAcDel} onCancel={() => setAcDelete(CLOSED)} />
      <DeleteConfirmationModal isOpen={mcDelete.isOpen} title="Delete Master Category?" description={`Delete "${mcDelete.name}"? This cannot be undone.`} isLoading={mcDel} onConfirm={handleMcDel} onCancel={() => setMcDelete(CLOSED)} />
      <DeleteConfirmationModal isOpen={scDelete.isOpen} title="Delete Sub Category?"   description={`Delete "${scDelete.name}"? This cannot be undone.`} isLoading={scDel} onConfirm={handleScDel} onCancel={() => setScDelete(CLOSED)} />
    </>
  )
}