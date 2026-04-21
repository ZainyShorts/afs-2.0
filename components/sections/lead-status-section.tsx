"use client"

import { useState, useEffect, useCallback } from "react"
import { Activity, Shield } from "lucide-react"
import { toast } from "sonner"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce }            from "@/hooks/useDebounce"

import { apiFetch } from "@/lib/api"
import type { EditState, DeleteBase } from "@/lib/types"
import {
  Card, CardHeader, AddBar, SearchBar,
  ListItem, InlineEdit, RowActions,
  EmptyList, LoadingList,
} from "@/components/ui/ui-primitives"

// ─── Types ────────────────────────────────────────────────────────────────────

interface LeadStatus {
  _id: string
  name: string
  order: number
  isDefault: boolean
  createdAt: string
}

const EMPTY_DELETE: DeleteBase = { isOpen: false, id: "", name: "" }

// ─── Status badge colour map ──────────────────────────────────────────────────

const STATUS_COLORS: Record<string, string> = {
  "New Lead":             "bg-sky-50    text-sky-700    ring-sky-200",
  "Contacted":            "bg-yellow-50 text-yellow-700 ring-yellow-200",
  "Qualified":            "bg-teal-50   text-teal-700   ring-teal-200",
  "Site Visit Scheduled": "bg-purple-50 text-purple-700 ring-purple-200",
  "Site Visit Done":      "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "Negotiation":          "bg-orange-50 text-orange-700 ring-orange-200",
  "Closed Won":           "bg-green-50  text-green-700  ring-green-200",
  "Closed Lost":          "bg-red-50    text-red-700    ring-red-200",
  "Pending":              "bg-slate-100 text-slate-600  ring-slate-200",
}

const statusColor = (name: string) =>
  STATUS_COLORS[name] ?? "bg-slate-100 text-slate-600 ring-slate-200"

// ─── LeadStatusSection ────────────────────────────────────────────────────────

export function LeadStatusSection() {
  const [statuses,    setStatuses]    = useState<LeadStatus[]>([])
  const [isLoading,   setIsLoading]   = useState(true)
  const [addInput,    setAddInput]    = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [isAdding,    setIsAdding]    = useState(false)
  const [editState,   setEditState]   = useState<EditState | null>(null)
  const [isSaving,    setIsSaving]    = useState(false)
  const [isDeleting,  setIsDeleting]  = useState(false)
  const [deleteModal, setDeleteModal] = useState<DeleteBase>(EMPTY_DELETE)

  const dSearch = useDebounce(searchInput, 350)

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchStatuses = useCallback(async (search?: string) => {
    setIsLoading(true)
    try {
      const data = await apiFetch<LeadStatus[]>(
        `/api/lead-statuses${search ? `?search=${encodeURIComponent(search)}` : ""}`
      )
      setStatuses(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load statuses.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetchStatuses() },                          [fetchStatuses])
  useEffect(() => { fetchStatuses(dSearch || undefined) }, [dSearch, fetchStatuses])

  // ── Add ──────────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    const name = addInput.trim()
    if (!name) return
    setIsAdding(true)
    try {
      const item = await apiFetch<LeadStatus>("/api/lead-statuses", {
        method: "POST",
        body: JSON.stringify({ name }),
      })
      setStatuses(prev => [...prev, item])
      setAddInput("")
      toast.success("Status added.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAdding(false)
    }
  }

  // ── Edit ─────────────────────────────────────────────────────────────────
  const handleEditSave = async () => {
    if (!editState?.value.trim()) return
    setIsSaving(true)
    try {
      const updated = await apiFetch<LeadStatus>(
        `/api/lead-statuses/${editState.id}`,
        { method: "PATCH", body: JSON.stringify({ name: editState.value.trim() }) }
      )
      setStatuses(prev => prev.map(s => s._id === updated._id ? updated : s))
      toast.success("Status updated.")
      setEditState(null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsSaving(false)
    }
  }

  // ── Delete ───────────────────────────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await apiFetch(`/api/lead-statuses/${deleteModal.id}`, { method: "DELETE" })
      setStatuses(prev => prev.filter(s => s._id !== deleteModal.id))
      toast.success("Status deleted.")
      setDeleteModal(EMPTY_DELETE)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsDeleting(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="max-w-xl">
        <Card>
          <CardHeader
            icon={<Activity className="h-4 w-4" />}
            title="Pipeline Statuses"
            count={statuses.length}
            accent="text-violet-500"
          />
          <AddBar
            value={addInput}
            onChange={setAddInput}
            onAdd={handleAdd}
            isAdding={isAdding}
            placeholder="e.g. Follow Up Required…"
          />
          <SearchBar
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search statuses…"
          />
          <ul className="divide-y divide-slate-100">
            {isLoading ? (
              <LoadingList />
            ) : statuses.length === 0 ? (
              <EmptyList icon={Activity} label="No statuses yet" />
            ) : (
              statuses.map(s => (
                <ListItem key={s._id}>
                  {editState?.id === s._id ? (
                    <InlineEdit
                      state={editState}
                      isSaving={isSaving}
                      onChange={v => setEditState(prev => prev ? { ...prev, value: v } : null)}
                      onSave={handleEditSave}
                      onCancel={() => setEditState(null)}
                    />
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium ring-1 ${statusColor(s.name)}`}>
                          {s.name}
                        </span>
                        {s.isDefault && (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <Shield className="h-3 w-3" /> Pre-seeded
                          </span>
                        )}
                      </div>
                      <RowActions
                        onEdit={() => setEditState({ id: s._id, value: s.name })}
                        onDelete={() => setDeleteModal({ isOpen: true, id: s._id, name: s.name })}
                      />
                    </>
                  )}
                </ListItem>
              ))
            )}
          </ul>
        </Card>

        <p className="mt-3 text-xs text-slate-400 px-1">
          * Deleting a status assigned to existing leads will return an error with the count of affected leads.
        </p>
      </div>

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Lead Status"
        description="Are you sure? If this status is assigned to any leads, deletion will be blocked."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(EMPTY_DELETE)}
      />
    </>
  )
}