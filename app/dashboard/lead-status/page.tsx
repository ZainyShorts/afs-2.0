"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, Trash2, Activity, Search, Loader2, Pencil, X, Check, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sidebar } from "@/components/sidebar"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce } from "@/hooks/useDebounce"
import { toast } from "sonner"

interface LeadStatus { _id: string; name: string; order: number; isDefault: boolean; createdAt: string }
interface EditState  { id: string; value: string }

const STATUS_COLORS: Record<string, string> = {
  "New Lead":             "bg-blue-100 text-blue-700 border-blue-200",
  "Contacted":            "bg-yellow-100 text-yellow-700 border-yellow-200",
  "Qualified":            "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Site Visit Scheduled": "bg-purple-100 text-purple-700 border-purple-200",
  "Site Visit Done":      "bg-indigo-100 text-indigo-700 border-indigo-200",
  "Negotiation":          "bg-orange-100 text-orange-700 border-orange-200",
  "Closed Won":           "bg-green-100 text-green-700 border-green-200",
  "Closed Lost":          "bg-red-100 text-red-700 border-red-200",
  "Pending":              "bg-gray-100 text-gray-600 border-gray-200",
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res  = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? "Something went wrong.")
  return (json.data ?? json) as T
}

export default function LeadStatusSettingsPage() {
  const [statuses,   setStatuses]   = useState<LeadStatus[]>([])
  const [isLoading,  setIsLoading]  = useState(true)
  const [addInput,   setAddInput]   = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [isAdding,   setIsAdding]   = useState(false)
  const [editState,  setEditState]  = useState<EditState | null>(null)
  const [isSaving,   setIsSaving]   = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; name: string }>({
    isOpen: false, id: "", name: "",
  })

  const debouncedSearch = useDebounce(searchInput, 350)

  const fetchStatuses = useCallback(async (search?: string) => {
    setIsLoading(true)
    try {
      const params = search ? `?search=${encodeURIComponent(search)}` : ""
      const data   = await apiFetch<LeadStatus[]>(`/api/lead-statuses${params}`)
      setStatuses(Array.isArray(data) ? data : [])
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load lead statuses.")
    } finally { setIsLoading(false) }
  }, [])

  useEffect(() => { fetchStatuses() },                                      [fetchStatuses])
  useEffect(() => { fetchStatuses(debouncedSearch || undefined) },          [debouncedSearch, fetchStatuses])

  const handleAdd = async () => {
    const name = addInput.trim(); if (!name) return
    setIsAdding(true)
    try {
      const item = await apiFetch<LeadStatus>("/api/lead-statuses", { method: "POST", body: JSON.stringify({ name }) })
      setStatuses((p) => [...p, item])
      setAddInput("")
      toast.success("Lead status added.")
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed.") }
    finally { setIsAdding(false) }
  }

  const handleEditSave = async () => {
    if (!editState?.value.trim()) return
    setIsSaving(true)
    try {
      const updated = await apiFetch<LeadStatus>(`/api/lead-statuses/${editState.id}`, {
        method: "PATCH", body: JSON.stringify({ name: editState.value.trim() }),
      })
      setStatuses((p) => p.map((s) => s._id === updated._id ? updated : s))
      toast.success("Lead status updated.")
      setEditState(null)
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Failed.") }
    finally { setIsSaving(false) }
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await apiFetch(`/api/lead-statuses/${deleteModal.id}`, { method: "DELETE" })
      setStatuses((p) => p.filter((s) => s._id !== deleteModal.id))
      toast.success("Lead status deleted.")
      setDeleteModal({ isOpen: false, id: "", name: "" })
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
    } finally { setIsDeleting(false) }
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar />
      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8 max-w-2xl">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold">Lead Statuses</h1>
            <p className="text-muted-foreground mt-1">
              Manage statuses available in the lead pipeline. Pre-seeded statuses are protected.
            </p>
          </div>

          <section className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
              <div className="h-8 w-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                <Activity className="h-4 w-4 text-indigo-600" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Lead Pipeline Statuses</h2>
                <p className="text-xs text-muted-foreground">{statuses.length} statuses</p>
              </div>
            </div>

            {/* Add + Search */}
            <div className="px-5 py-4 border-b border-border space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Follow Up Required"
                  value={addInput}
                  onChange={(e) => setAddInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                  className="bg-muted/30 text-sm"
                  disabled={isAdding}
                />
                <Button onClick={handleAdd} size="sm" disabled={isAdding || !addInput.trim()} className="flex-shrink-0 flex items-center gap-1.5">
                  {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  Add
                </Button>
              </div>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Search statuses…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="bg-muted/30 text-sm pl-8"
                />
                {searchInput && (
                  <button onClick={() => setSearchInput("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <ul className="divide-y divide-border">
              {isLoading ? (
                <li className="flex items-center justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </li>
              ) : statuses.length === 0 ? (
                <li className="flex flex-col items-center justify-center py-10 text-center">
                  <p className="text-sm text-muted-foreground">
                    {searchInput ? "No results found." : "No lead statuses found."}
                  </p>
                </li>
              ) : statuses.map((status) => (
                <li key={status._id} className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/20 transition-colors group">
                  {editState?.id === status._id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        value={editState.value}
                        onChange={(e) => setEditState((p) => p ? { ...p, value: e.target.value } : null)}
                        onKeyDown={(e) => { if (e.key === "Enter") handleEditSave(); if (e.key === "Escape") setEditState(null) }}
                        autoFocus className="h-7 text-sm py-0" disabled={isSaving}
                      />
                      <button onClick={handleEditSave} disabled={isSaving || !editState.value.trim()} className="p-1 rounded hover:bg-green-50 text-green-600 disabled:opacity-40">
                        {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      </button>
                      <button onClick={() => setEditState(null)} className="p-1 rounded hover:bg-muted text-muted-foreground">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${STATUS_COLORS[status.name] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}>
                          {status.name}
                        </span>
                        {status.isDefault && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Shield className="h-3 w-3" /> Pre-seeded
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditState({ id: status._id, value: status.name })}
                          className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteModal({ isOpen: true, id: status._id, name: status.name })}
                          className="p-1 rounded hover:bg-red-50 text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <p className="mt-4 text-xs text-muted-foreground">
            * Deleting a status that is assigned to existing leads will return an error with the count of affected leads.
          </p>
        </div>
      </main>

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Lead Status"
        description="Are you sure? If this status is assigned to any leads, deletion will be blocked and you'll see how many leads are affected."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, id: "", name: "" })}
      />
    </div>
  )
}