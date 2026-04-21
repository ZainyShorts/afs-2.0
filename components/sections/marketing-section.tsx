"use client"

import { useState, useEffect, useCallback } from "react"
import { Megaphone, Share2, ChevronDown } from "lucide-react"
import { toast } from "sonner"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce }            from "@/hooks/useDebounce"

import { apiFetch }  from "@/lib/api"
import type { EditState } from "@/lib/types"
import {
  Card, CardHeader, AddBar, SearchBar,
  ListItem, InlineEdit, RowActions,
  EmptyList, LoadingList,
} from "@/components/ui/ui-primitives"

// ─── Types ────────────────────────────────────────────────────────────────────

interface MarketingMethod {
  _id: string
  name: string
  createdAt: string
}

interface MarketingSource {
  _id: string
  name: string
  marketingMethodId: string
  marketingMethod?: { _id: string; name: string }
  createdAt: string
}

type DeleteKind = "method" | "source"

interface DeleteTarget {
  isOpen: boolean
  id: string
  name: string
  kind: DeleteKind
}

const EMPTY_DELETE: DeleteTarget = { isOpen: false, id: "", name: "", kind: "method" }

// ─── Marketing Methods panel ──────────────────────────────────────────────────

function MethodsPanel({
  methods,
  isLoading,
  methodInput,
  setMethodInput,
  methodSearch,
  setMethodSearch,
  isAdding,
  onAdd,
  editState,
  isSaving,
  onEditStart,
  onEditChange,
  onEditSave,
  onEditCancel,
  onDelete,
}: {
  methods: MarketingMethod[]
  isLoading: boolean
  methodInput: string
  setMethodInput: (v: string) => void
  methodSearch: string
  setMethodSearch: (v: string) => void
  isAdding: boolean
  onAdd: () => void
  editState: EditState | null
  isSaving: boolean
  onEditStart: (m: MarketingMethod) => void
  onEditChange: (v: string) => void
  onEditSave: () => void
  onEditCancel: () => void
  onDelete: (m: MarketingMethod) => void
}) {
  return (
    <Card>
      <CardHeader
        icon={<Megaphone className="h-4 w-4" />}
        title="Marketing Methods"
        count={methods.length}
        accent="text-sky-500"
      />
      <AddBar
        value={methodInput}
        onChange={setMethodInput}
        onAdd={onAdd}
        isAdding={isAdding}
        placeholder="e.g. Direct, Digital…"
      />
      <SearchBar
        value={methodSearch}
        onChange={setMethodSearch}
        placeholder="Search methods…"
      />
      <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
        {isLoading ? (
          <LoadingList />
        ) : methods.length === 0 ? (
          <EmptyList
            icon={Megaphone}
            label="No methods yet"
            sub="Type a name above and press Add"
          />
        ) : (
          methods.map(m => (
            <ListItem key={m._id}>
              {editState?.id === m._id ? (
                <InlineEdit
                  state={editState}
                  isSaving={isSaving}
                  onChange={onEditChange}
                  onSave={onEditSave}
                  onCancel={onEditCancel}
                />
              ) : (
                <>
                  <span className="text-sm font-medium text-slate-700">{m.name}</span>
                  <RowActions
                    onEdit={() => onEditStart(m)}
                    onDelete={() => onDelete(m)}
                  />
                </>
              )}
            </ListItem>
          ))
        )}
      </ul>
    </Card>
  )
}

// ─── Marketing Sources panel ──────────────────────────────────────────────────

function SourcesPanel({
  sources,
  methods,
  isLoading,
  sourceInput,
  setSourceInput,
  sourceMethodId,
  setSourceMethodId,
  sourceSearch,
  setSourceSearch,
  isAdding,
  onAdd,
  editState,
  isSaving,
  onEditStart,
  onEditChange,
  onEditMethodChange,
  onEditSave,
  onEditCancel,
  onDelete,
}: {
  sources: MarketingSource[]
  methods: MarketingMethod[]
  isLoading: boolean
  sourceInput: string
  setSourceInput: (v: string) => void
  sourceMethodId: string
  setSourceMethodId: (v: string) => void
  sourceSearch: string
  setSourceSearch: (v: string) => void
  isAdding: boolean
  onAdd: () => void
  editState: EditState | null
  isSaving: boolean
  onEditStart: (s: MarketingSource) => void
  onEditChange: (v: string) => void
  onEditMethodChange: (v: string) => void
  onEditSave: () => void
  onEditCancel: () => void
  onDelete: (s: MarketingSource) => void
}) {
  return (
    <Card>
      <CardHeader
        icon={<Share2 className="h-4 w-4" />}
        title="Marketing Sources"
        count={sources.length}
        accent="text-emerald-500"
      />
      <AddBar
        value={sourceInput}
        onChange={setSourceInput}
        onAdd={onAdd}
        isAdding={isAdding}
        placeholder="e.g. Telemarketing…"
        disabled={!sourceMethodId}
      >
        {/* Method selector */}
        <div className="relative">
          <select
            value={sourceMethodId}
            onChange={e => setSourceMethodId(e.target.value)}
            className="w-full h-9 rounded-xl border border-slate-200 bg-white px-3 pr-8 text-sm appearance-none focus:outline-none focus:ring-1 focus:ring-slate-400"
          >
            <option value="">Select a marketing method…</option>
            {methods.map(m => (
              <option key={m._id} value={m._id}>{m.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
        </div>
      </AddBar>

      <SearchBar
        value={sourceSearch}
        onChange={setSourceSearch}
        placeholder="Search sources…"
      />

      <ul className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
        {isLoading ? (
          <LoadingList />
        ) : sources.length === 0 ? (
          <EmptyList
            icon={Share2}
            label="No sources yet"
            sub="Select a method, type a name and press Add"
          />
        ) : (
          sources.map(s => (
            <ListItem key={s._id}>
              {editState?.id === s._id ? (
                /* Inline edit for source (method + name) */
                <SourceInlineEdit
                  editState={editState}
                  methods={methods}
                  isSaving={isSaving}
                  onNameChange={onEditChange}
                  onMethodChange={onEditMethodChange}
                  onSave={onEditSave}
                  onCancel={onEditCancel}
                />
              ) : (
                <>
                  <div>
                    <p className="text-sm font-medium text-slate-700">{s.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {s.marketingMethod?.name ?? "—"}
                    </p>
                  </div>
                  <RowActions
                    onEdit={() => onEditStart(s)}
                    onDelete={() => onDelete(s)}
                  />
                </>
              )}
            </ListItem>
          ))
        )}
      </ul>
    </Card>
  )
}

// ─── Source inline-edit (has method dropdown + name input) ────────────────────

import { Loader2, Check, X } from "lucide-react"
import { Input }              from "@/components/ui/input"

function SourceInlineEdit({
  editState,
  methods,
  isSaving,
  onNameChange,
  onMethodChange,
  onSave,
  onCancel,
}: {
  editState: EditState
  methods: MarketingMethod[]
  isSaving: boolean
  onNameChange: (v: string) => void
  onMethodChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
}) {
  return (
    <div className="flex items-center gap-2 flex-1">
      <div className="flex flex-col gap-1 flex-1">
        {/* Method selector */}
        <div className="relative">
          <select
            value={editState.methodId ?? ""}
            onChange={e => onMethodChange(e.target.value)}
            disabled={isSaving}
            className="w-full h-7 rounded border border-slate-200 bg-white px-2 pr-7 text-xs appearance-none focus:outline-none"
          >
            {methods.map(m => (
              <option key={m._id} value={m._id}>{m.name}</option>
            ))}
          </select>
          <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
        </div>
        {/* Name input */}
        <Input
          value={editState.value}
          onChange={e => onNameChange(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter")  onSave()
            if (e.key === "Escape") onCancel()
          }}
          autoFocus
          disabled={isSaving}
          className="h-7 text-sm py-0"
        />
      </div>

      <button
        onClick={onSave}
        disabled={isSaving || !editState.value.trim()}
        className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 disabled:opacity-40"
      >
        {isSaving
          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
          : <Check   className="h-3.5 w-3.5" />
        }
      </button>
      <button
        onClick={onCancel}
        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

// ─── Main MarketingSection export ─────────────────────────────────────────────

export function MarketingSection() {
  // ── Data ──────────────────────────────────────────────────────────────────
  const [methods,        setMethods]        = useState<MarketingMethod[]>([])
  const [sources,        setSources]        = useState<MarketingSource[]>([])
  const [methodsLoading, setMethodsLoading] = useState(true)
  const [sourcesLoading, setSourcesLoading] = useState(true)

  // ── Form inputs ───────────────────────────────────────────────────────────
  const [methodInput,    setMethodInput]    = useState("")
  const [sourceInput,    setSourceInput]    = useState("")
  const [sourceMethodId, setSourceMethodId] = useState("")
  const [methodSearch,   setMethodSearch]   = useState("")
  const [sourceSearch,   setSourceSearch]   = useState("")

  // ── Async flags ───────────────────────────────────────────────────────────
  const [isAddingMethod, setIsAddingMethod] = useState(false)
  const [isAddingSource, setIsAddingSource] = useState(false)
  const [isDeleting,     setIsDeleting]     = useState(false)

  // ── Edit states ───────────────────────────────────────────────────────────
  const [methodEdit,     setMethodEdit]     = useState<EditState | null>(null)
  const [sourceEdit,     setSourceEdit]     = useState<EditState | null>(null)
  const [isSavingMethod, setIsSavingMethod] = useState(false)
  const [isSavingSource, setIsSavingSource] = useState(false)

  // ── Delete modal ──────────────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(EMPTY_DELETE)

  const dMethodSearch = useDebounce(methodSearch, 350)
  const dSourceSearch = useDebounce(sourceSearch, 350)

  // ── Fetchers ──────────────────────────────────────────────────────────────

  const fetchMethods = useCallback(async (search?: string) => {
    setMethodsLoading(true)
    try {
      const data = await apiFetch<MarketingMethod[]>(
        `/api/marketing-methods${search ? `?search=${encodeURIComponent(search)}` : ""}`
      )
      setMethods(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load methods.")
    } finally {
      setMethodsLoading(false)
    }
  }, [])

  const fetchSources = useCallback(async (search?: string) => {
    setSourcesLoading(true)
    try {
      const data = await apiFetch<MarketingSource[]>(
        `/api/marketing-sources${search ? `?search=${encodeURIComponent(search)}` : ""}`
      )
      setSources(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load sources.")
    } finally {
      setSourcesLoading(false)
    }
  }, [])

  useEffect(() => { fetchMethods() }, [fetchMethods])
  useEffect(() => { fetchSources() }, [fetchSources])
  useEffect(() => { fetchMethods(dMethodSearch || undefined) }, [dMethodSearch, fetchMethods])
  useEffect(() => { fetchSources(dSourceSearch || undefined) }, [dSourceSearch, fetchSources])

  // ── CRUD: Methods ─────────────────────────────────────────────────────────

  const handleAddMethod = async () => {
    const name = methodInput.trim()
    if (!name) return
    setIsAddingMethod(true)
    try {
      const item = await apiFetch<MarketingMethod>("/api/marketing-methods", {
        method: "POST",
        body: JSON.stringify({ name }),
      })
      setMethods(prev => [item, ...prev])
      setMethodInput("")
      toast.success("Method added.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAddingMethod(false)
    }
  }

  const handleSaveMethodEdit = async () => {
    if (!methodEdit?.value.trim()) return
    setIsSavingMethod(true)
    try {
      const updated = await apiFetch<MarketingMethod>(
        `/api/marketing-methods/${methodEdit.id}`,
        { method: "PATCH", body: JSON.stringify({ name: methodEdit.value.trim() }) }
      )
      setMethods(prev => prev.map(m => m._id === updated._id ? updated : m))
      toast.success("Method updated.")
      setMethodEdit(null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsSavingMethod(false)
    }
  }

  // ── CRUD: Sources ─────────────────────────────────────────────────────────

  const handleAddSource = async () => {
    const name = sourceInput.trim()
    if (!name || !sourceMethodId) return
    setIsAddingSource(true)
    try {
      const item = await apiFetch<MarketingSource>("/api/marketing-sources", {
        method: "POST",
        body: JSON.stringify({ name, marketingMethodId: sourceMethodId }),
      })
      setSources(prev => [item, ...prev])
      setSourceInput("")
      toast.success("Source added.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAddingSource(false)
    }
  }

  const handleSaveSourceEdit = async () => {
    if (!sourceEdit?.value.trim() || !sourceEdit.methodId) return
    setIsSavingSource(true)
    try {
      const updated = await apiFetch<MarketingSource>(
        `/api/marketing-sources/${sourceEdit.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: sourceEdit.value.trim(),
            marketingMethodId: sourceEdit.methodId,
          }),
        }
      )
      setSources(prev => prev.map(s => s._id === updated._id ? updated : s))
      toast.success("Source updated.")
      setSourceEdit(null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsSavingSource(false)
    }
  }

  // ── CRUD: Delete (shared) ─────────────────────────────────────────────────

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    const url = deleteTarget.kind === "method"
      ? `/api/marketing-methods/${deleteTarget.id}`
      : `/api/marketing-sources/${deleteTarget.id}`
    try {
      await apiFetch(url, { method: "DELETE" })
      if (deleteTarget.kind === "method") {
        setMethods(prev => prev.filter(m => m._id !== deleteTarget.id))
      } else {
        setSources(prev => prev.filter(s => s._id !== deleteTarget.id))
      }
      toast.success("Deleted.")
      setDeleteTarget(EMPTY_DELETE)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsDeleting(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MethodsPanel
          methods={methods}
          isLoading={methodsLoading}
          methodInput={methodInput}
          setMethodInput={setMethodInput}
          methodSearch={methodSearch}
          setMethodSearch={setMethodSearch}
          isAdding={isAddingMethod}
          onAdd={handleAddMethod}
          editState={methodEdit}
          isSaving={isSavingMethod}
          onEditStart={m => setMethodEdit({ id: m._id, value: m.name })}
          onEditChange={v => setMethodEdit(prev => prev ? { ...prev, value: v } : null)}
          onEditSave={handleSaveMethodEdit}
          onEditCancel={() => setMethodEdit(null)}
          onDelete={m => setDeleteTarget({ isOpen: true, id: m._id, name: m.name, kind: "method" })}
        />

        <SourcesPanel
          sources={sources}
          methods={methods}
          isLoading={sourcesLoading}
          sourceInput={sourceInput}
          setSourceInput={setSourceInput}
          sourceMethodId={sourceMethodId}
          setSourceMethodId={setSourceMethodId}
          sourceSearch={sourceSearch}
          setSourceSearch={setSourceSearch}
          isAdding={isAddingSource}
          onAdd={handleAddSource}
          editState={sourceEdit}
          isSaving={isSavingSource}
          onEditStart={s => setSourceEdit({ id: s._id, value: s.name, methodId: s.marketingMethodId })}
          onEditChange={v => setSourceEdit(prev => prev ? { ...prev, value: v } : null)}
          onEditMethodChange={v => setSourceEdit(prev => prev ? { ...prev, methodId: v } : null)}
          onEditSave={handleSaveSourceEdit}
          onEditCancel={() => setSourceEdit(null)}
          onDelete={s => setDeleteTarget({ isOpen: true, id: s._id, name: s.name, kind: "source" })}
        />
      </div>

      <DeleteConfirmationModal
        isOpen={deleteTarget.isOpen}
        title={`Delete Marketing ${deleteTarget.kind === "method" ? "Method" : "Source"}`}
        description={
          deleteTarget.kind === "method"
            ? "Deleting this method will fail if any sources are linked to it."
            : "Are you sure you want to delete this marketing source?"
        }
        itemName={deleteTarget.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(EMPTY_DELETE)}
      />
    </>
  )
}