"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, Trash2, Megaphone, Share2, Search, Loader2, Pencil, X, Check, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sidebar } from "@/components/sidebar"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce } from "@/hooks/useDebounce"
import { toast } from "sonner"

// ─── Types ────────────────────────────────────────────────────────
interface MarketingMethod { _id: string; name: string; createdAt: string }
interface MarketingSource { _id: string; name: string; marketingMethodId: string; marketingMethod?: { _id: string; name: string }; createdAt: string }
interface EditState { id: string; value: string; methodId?: string }
type DeleteTarget = { isOpen: boolean; id: string; name: string; kind: "method" | "source" }

const EMPTY_DELETE: DeleteTarget = { isOpen: false, id: "", name: "", kind: "method" }

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res  = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? "Something went wrong.")
  return (json.data ?? json) as T
}

// ─── Method Section ───────────────────────────────────────────────
function MethodSection({
  methods, isLoading, addInput, searchInput, isAdding, editState, isSaving,
  onAddInputChange, onSearchChange, onAdd, onDeleteClick, onEditStart, onEditChange, onEditSave, onEditCancel,
}: {
  methods: MarketingMethod[]; isLoading: boolean; addInput: string; searchInput: string
  isAdding: boolean; editState: EditState | null; isSaving: boolean
  onAddInputChange: (v: string) => void; onSearchChange: (v: string) => void; onAdd: () => void
  onDeleteClick: (m: MarketingMethod) => void; onEditStart: (m: MarketingMethod) => void
  onEditChange: (v: string) => void; onEditSave: () => void; onEditCancel: () => void
}) {
  return (
    <section className="bg-white rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
        <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
          <Megaphone className="h-4 w-4 text-blue-600" />
        </div>
        <div>
          <h2 className="text-sm font-semibold">Marketing Methods</h2>
          <p className="text-xs text-muted-foreground">{methods.length} added</p>
        </div>
      </div>

      <div className="px-5 py-4 border-b border-border space-y-2">
        <div className="flex gap-2">
          <Input placeholder="e.g. Direct" value={addInput} onChange={(e) => onAddInputChange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onAdd()} className="bg-muted/30 text-sm" disabled={isAdding} />
          <Button onClick={onAdd} size="sm" disabled={isAdding || !addInput.trim()} className="flex-shrink-0 flex items-center gap-1.5">
            {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search methods…" value={searchInput} onChange={(e) => onSearchChange(e.target.value)} className="bg-muted/30 text-sm pl-8" />
          {searchInput && <button onClick={() => onSearchChange("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
        </div>
      </div>

      <ul className="divide-y divide-border max-h-96 overflow-y-auto flex-1">
        {isLoading ? (
          <li className="flex items-center justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></li>
        ) : methods.length === 0 ? (
          <li className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm text-muted-foreground">{searchInput ? "No results found." : "No marketing methods added yet."}</p>
            {!searchInput && <p className="text-xs text-muted-foreground/70 mt-0.5">Type a name above and press Add</p>}
          </li>
        ) : methods.map((m) => (
          <li key={m._id} className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors group">
            {editState?.id === m._id ? (
              <div className="flex items-center gap-2 flex-1">
                <Input value={editState.value} onChange={(e) => onEditChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEditSave(); if (e.key === "Escape") onEditCancel() }} autoFocus className="h-7 text-sm py-0" disabled={isSaving} />
                <button onClick={onEditSave} disabled={isSaving || !editState.value.trim()} className="p-1 rounded hover:bg-green-50 text-green-600 disabled:opacity-40">
                  {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                </button>
                <button onClick={onEditCancel} className="p-1 rounded hover:bg-muted text-muted-foreground"><X className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <>
                <span className="text-sm font-medium">{m.name}</span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => onEditStart(m)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => onDeleteClick(m)} className="p-1 rounded hover:bg-red-50 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

// ─── Source Section ───────────────────────────────────────────────
function SourceSection({
  sources, methods, isLoading, addInput, addMethodId, searchInput, isAdding, editState, isSaving,
  onAddInputChange, onAddMethodChange, onSearchChange, onAdd, onDeleteClick, onEditStart,
  onEditChange, onEditMethodChange, onEditSave, onEditCancel,
}: {
  sources: MarketingSource[]; methods: MarketingMethod[]; isLoading: boolean
  addInput: string; addMethodId: string; searchInput: string
  isAdding: boolean; editState: EditState | null; isSaving: boolean
  onAddInputChange: (v: string) => void; onAddMethodChange: (v: string) => void; onSearchChange: (v: string) => void; onAdd: () => void
  onDeleteClick: (s: MarketingSource) => void; onEditStart: (s: MarketingSource) => void
  onEditChange: (v: string) => void; onEditMethodChange: (v: string) => void; onEditSave: () => void; onEditCancel: () => void
}) {
  return (
    <section className="bg-white rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
        <div className="h-8 w-8 rounded-lg bg-emerald-100 flex items-center justify-center">
          <Share2 className="h-4 w-4 text-emerald-600" />
        </div>
        <div>
          <h2 className="text-sm font-semibold">Marketing Sources</h2>
          <p className="text-xs text-muted-foreground">{sources.length} added</p>
        </div>
      </div>

      <div className="px-5 py-4 border-b border-border space-y-2">
        {/* Method selector */}
        <div className="relative">
          <select value={addMethodId} onChange={(e) => onAddMethodChange(e.target.value)} className="w-full h-9 rounded-md border border-input bg-muted/30 px-3 pr-8 text-sm appearance-none focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">Select marketing method…</option>
            {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
        </div>
        <div className="flex gap-2">
          <Input placeholder="e.g. Telemarketing" value={addInput} onChange={(e) => onAddInputChange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onAdd()} className="bg-muted/30 text-sm" disabled={isAdding || !addMethodId} />
          <Button onClick={onAdd} size="sm" disabled={isAdding || !addInput.trim() || !addMethodId} className="flex-shrink-0 flex items-center gap-1.5">
            {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input placeholder="Search sources…" value={searchInput} onChange={(e) => onSearchChange(e.target.value)} className="bg-muted/30 text-sm pl-8" />
          {searchInput && <button onClick={() => onSearchChange("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
        </div>
      </div>

      <ul className="divide-y divide-border max-h-96 overflow-y-auto flex-1">
        {isLoading ? (
          <li className="flex items-center justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></li>
        ) : sources.length === 0 ? (
          <li className="flex flex-col items-center justify-center py-10 text-center">
            <p className="text-sm text-muted-foreground">{searchInput ? "No results found." : "No marketing sources added yet."}</p>
            {!searchInput && <p className="text-xs text-muted-foreground/70 mt-0.5">Select a method, type a name and press Add</p>}
          </li>
        ) : sources.map((s) => (
          <li key={s._id} className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors group">
            {editState?.id === s._id ? (
              <div className="flex items-center gap-2 flex-1">
                <div className="flex flex-col gap-1 flex-1">
                  <div className="relative">
                    <select value={editState.methodId ?? ""} onChange={(e) => onEditMethodChange(e.target.value)} className="w-full h-7 rounded border border-input bg-muted/30 px-2 pr-7 text-xs appearance-none focus:outline-none focus:ring-2 focus:ring-ring" disabled={isSaving}>
                      {methods.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
                    </select>
                    <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
                  </div>
                  <Input value={editState.value} onChange={(e) => onEditChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") onEditSave(); if (e.key === "Escape") onEditCancel() }} autoFocus className="h-7 text-sm py-0" disabled={isSaving} />
                </div>
                <button onClick={onEditSave} disabled={isSaving || !editState.value.trim()} className="p-1 rounded hover:bg-green-50 text-green-600 disabled:opacity-40">
                  {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                </button>
                <button onClick={onEditCancel} className="p-1 rounded hover:bg-muted text-muted-foreground"><X className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="text-xs text-muted-foreground">{s.marketingMethod?.name ?? "—"}</span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => onEditStart(s)} className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => onDeleteClick(s)} className="p-1 rounded hover:bg-red-50 text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

// ─── Page ─────────────────────────────────────────────────────────
export default function MarketingSettingsPage() {
  const [methods,       setMethods]       = useState<MarketingMethod[]>([])
  const [sources,       setSources]       = useState<MarketingSource[]>([])
  const [methodsLoading, setMethodsLoading] = useState(true)
  const [sourcesLoading, setSourcesLoading] = useState(true)
  const [methodInput,   setMethodInput]   = useState("")
  const [sourceInput,   setSourceInput]   = useState("")
  const [sourceMethodId, setSourceMethodId] = useState("")
  const [methodSearch,  setMethodSearch]  = useState("")
  const [sourceSearch,  setSourceSearch]  = useState("")
  const [isAddingMethod, setIsAddingMethod] = useState(false)
  const [isAddingSource, setIsAddingSource] = useState(false)
  const [isDeleting,    setIsDeleting]    = useState(false)
  const [methodEdit,    setMethodEdit]    = useState<EditState | null>(null)
  const [sourceEdit,    setSourceEdit]    = useState<EditState | null>(null)
  const [isSavingMethod, setIsSavingMethod] = useState(false)
  const [isSavingSource, setIsSavingSource] = useState(false)
  const [deleteTarget,  setDeleteTarget]  = useState<DeleteTarget>(EMPTY_DELETE)

  const debouncedMethodSearch = useDebounce(methodSearch, 350)
  const debouncedSourceSearch = useDebounce(sourceSearch, 350)

  const fetchMethods = useCallback(async (search?: string) => {
    setMethodsLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const data   = await apiFetch<MarketingMethod[]>(`/api/marketing-methods${params}`)
      setMethods(Array.isArray(data) ? data : [])
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load methods.")
    } finally { setMethodsLoading(false) }
  }, [])

  const fetchSources = useCallback(async (search?: string) => {
    setSourcesLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const data   = await apiFetch<MarketingSource[]>(`/api/marketing-sources${params}`)
      setSources(Array.isArray(data) ? data : [])
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load sources.")
    } finally { setSourcesLoading(false) }
  }, [])

  useEffect(() => { fetchMethods() }, [fetchMethods])
  useEffect(() => { fetchSources() }, [fetchSources])
  useEffect(() => { fetchMethods(debouncedMethodSearch || undefined) }, [debouncedMethodSearch, fetchMethods])
  useEffect(() => { fetchSources(debouncedSourceSearch || undefined) }, [debouncedSourceSearch, fetchSources])

  // Add method
  const handleAddMethod = async () => {
    const name = methodInput.trim(); if (!name) return
    setIsAddingMethod(true)
    try {
      const item = await apiFetch<MarketingMethod>("/api/marketing-methods", { method: "POST", body: JSON.stringify({ name }) })
      setMethods((p) => [item, ...p])
      setMethodInput("")
      toast.success("Marketing method added.")
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed.") }
    finally { setIsAddingMethod(false) }
  }

  // Add source
  const handleAddSource = async () => {
    const name = sourceInput.trim(); if (!name || !sourceMethodId) return
    setIsAddingSource(true)
    try {
      const item = await apiFetch<MarketingSource>("/api/marketing-sources", { method: "POST", body: JSON.stringify({ name, marketingMethodId: sourceMethodId }) })
      setSources((p) => [item, ...p])
      setSourceInput("")
      toast.success("Marketing source added.")
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed.") }
    finally { setIsAddingSource(false) }
  }

  // Delete
  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      const url = deleteTarget.kind === "method"
        ? `/api/marketing-methods/${deleteTarget.id}`
        : `/api/marketing-sources/${deleteTarget.id}`
      await apiFetch(url, { method: "DELETE" })
      if (deleteTarget.kind === "method") setMethods((p) => p.filter((m) => m._id !== deleteTarget.id))
      else setSources((p) => p.filter((s) => s._id !== deleteTarget.id))
      toast.success(`${deleteTarget.kind === "method" ? "Method" : "Source"} deleted.`)
      setDeleteTarget(EMPTY_DELETE)
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed to delete.") }
    finally { setIsDeleting(false) }
  }

  // Edit method save
  const handleMethodEditSave = async () => {
    if (!methodEdit?.value.trim()) return
    setIsSavingMethod(true)
    try {
      const updated = await apiFetch<MarketingMethod>(`/api/marketing-methods/${methodEdit.id}`, { method: "PATCH", body: JSON.stringify({ name: methodEdit.value.trim() }) })
      setMethods((p) => p.map((m) => m._id === updated._id ? updated : m))
      toast.success("Method updated."); setMethodEdit(null)
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed.") }
    finally { setIsSavingMethod(false) }
  }

  // Edit source save
  const handleSourceEditSave = async () => {
    if (!sourceEdit?.value.trim() || !sourceEdit.methodId) return
    setIsSavingSource(true)
    try {
      const updated = await apiFetch<MarketingSource>(`/api/marketing-sources/${sourceEdit.id}`, { method: "PATCH", body: JSON.stringify({ name: sourceEdit.value.trim(), marketingMethodId: sourceEdit.methodId }) })
      setSources((p) => p.map((s) => s._id === updated._id ? updated : s))
      toast.success("Source updated."); setSourceEdit(null)
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed.") }
    finally { setIsSavingSource(false) }
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar />
      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8 max-w-5xl">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold">Marketing Settings</h1>
            <p className="text-muted-foreground mt-1">Manage marketing methods and their sources</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <MethodSection
              methods={methods} isLoading={methodsLoading} addInput={methodInput} searchInput={methodSearch}
              isAdding={isAddingMethod} editState={methodEdit} isSaving={isSavingMethod}
              onAddInputChange={setMethodInput} onSearchChange={setMethodSearch} onAdd={handleAddMethod}
              onDeleteClick={(m) => setDeleteTarget({ isOpen: true, id: m._id, name: m.name, kind: "method" })}
              onEditStart={(m) => setMethodEdit({ id: m._id, value: m.name })}
              onEditChange={(v) => setMethodEdit((p) => p ? { ...p, value: v } : null)}
              onEditSave={handleMethodEditSave} onEditCancel={() => setMethodEdit(null)}
            />
            <SourceSection
              sources={sources} methods={methods} isLoading={sourcesLoading}
              addInput={sourceInput} addMethodId={sourceMethodId} searchInput={sourceSearch}
              isAdding={isAddingSource} editState={sourceEdit} isSaving={isSavingSource}
              onAddInputChange={setSourceInput} onAddMethodChange={setSourceMethodId} onSearchChange={setSourceSearch}
              onAdd={handleAddSource}
              onDeleteClick={(s) => setDeleteTarget({ isOpen: true, id: s._id, name: s.name, kind: "source" })}
              onEditStart={(s) => setSourceEdit({ id: s._id, value: s.name, methodId: s.marketingMethodId })}
              onEditChange={(v) => setSourceEdit((p) => p ? { ...p, value: v } : null)}
              onEditMethodChange={(v) => setSourceEdit((p) => p ? { ...p, methodId: v } : null)}
              onEditSave={handleSourceEditSave} onEditCancel={() => setSourceEdit(null)}
            />
          </div>
        </div>
      </main>
      <DeleteConfirmationModal
        isOpen={deleteTarget.isOpen}
        title={`Delete Marketing ${deleteTarget.kind === "method" ? "Method" : "Source"}`}
        description={deleteTarget.kind === "method"
          ? "Deleting this method will fail if any sources are linked to it. Detach all sources first."
          : "Are you sure you want to delete this marketing source?"}
        itemName={deleteTarget.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(EMPTY_DELETE)}
      />
    </div>
  )
}