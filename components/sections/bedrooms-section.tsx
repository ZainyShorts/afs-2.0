"use client"

import { useState, useEffect, useCallback } from "react"
import { BedDouble, Hash } from "lucide-react"
import { toast } from "sonner"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce }            from "@/hooks/useDebounce"

import { apiFetch } from "@/lib/api"
import type { DeleteBase } from "@/lib/types"
import {
  Card, CardHeader, SearchBar,
  ListItem, RowActions,
  EmptyList, LoadingList,
} from "@/components/ui/ui-primitives"

// ─── Types ────────────────────────────────────────────────────────────────────

interface Bedroom {
  _id: string
  count: number
  label: string
  createdAt: string
}

interface BedroomEditState {
  id: string
  count: string
  label: string
}

const EMPTY_DELETE: DeleteBase = { isOpen: false, id: "", name: "" }

// ─── Helper: safe parse count ─────────────────────────────────────────────────
// Count is optional — blank defaults to 0.

function parseCount(raw: string): { value: number; error: string | null } {
  const trimmed = raw.trim()
  if (trimmed === "") return { value: 0, error: null }
  const n = parseInt(trimmed, 10)
  if (isNaN(n) || n < 0) return { value: 0, error: "Count must be a whole number (0 or more)." }
  return { value: n, error: null }
}

// ─── BedroomsSection ──────────────────────────────────────────────────────────

export function BedroomsSection() {
  const [bedrooms,    setBedrooms]    = useState<Bedroom[]>([])
  const [isLoading,   setIsLoading]   = useState(true)
  const [countInput,  setCountInput]  = useState("")
  const [labelInput,  setLabelInput]  = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [isAdding,    setIsAdding]    = useState(false)
  const [editState,   setEditState]   = useState<BedroomEditState | null>(null)
  const [isSaving,    setIsSaving]    = useState(false)
  const [isDeleting,  setIsDeleting]  = useState(false)
  const [deleteModal, setDeleteModal] = useState<DeleteBase>(EMPTY_DELETE)

  const dSearch = useDebounce(searchInput, 350)

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchBedrooms = useCallback(async (search?: string) => {
    setIsLoading(true)
    try {
      const data = await apiFetch<Bedroom[]>(
        `/api/bedrooms${search ? `?search=${encodeURIComponent(search)}` : ""}`
      )
      setBedrooms(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load bedroom types.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { fetchBedrooms() },                          [fetchBedrooms])
  useEffect(() => { fetchBedrooms(dSearch || undefined) }, [dSearch, fetchBedrooms])

  // ── Add ──────────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    // Label is the only required field
    const label = labelInput.trim()
    if (!label) {
      toast.error("Please enter a label.")
      return
    }
    // Count is optional — blank = 0
    const { value: count, error: countError } = parseCount(countInput)
    if (countError) {
      toast.error(countError)
      return
    }
    setIsAdding(true)
    try {
      const item = await apiFetch<Bedroom>("/api/bedrooms", {
        method: "POST",
        body: JSON.stringify({ count, label }),
      })
      setBedrooms(prev => [...prev, item].sort((a, b) => a.count - b.count))
      setCountInput("")
      setLabelInput("")
      toast.success("Bedroom type added.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAdding(false)
    }
  }

  // ── Edit save ────────────────────────────────────────────────────────────
  const handleEditSave = async () => {
    if (!editState) return
    const label = editState.label.trim()
    if (!label) {
      toast.error("Label cannot be empty.")
      return
    }
    const { value: count, error: countError } = parseCount(editState.count)
    if (countError) {
      toast.error(countError)
      return
    }
    setIsSaving(true)
    try {
      const updated = await apiFetch<Bedroom>(
        `/api/bedrooms/${editState.id}`,
        { method: "PATCH", body: JSON.stringify({ count, label }) }
      )
      setBedrooms(prev =>
        prev.map(b => b._id === updated._id ? updated : b).sort((a, b) => a.count - b.count)
      )
      toast.success("Bedroom type updated.")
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
      await apiFetch(`/api/bedrooms/${deleteModal.id}`, { method: "DELETE" })
      setBedrooms(prev => prev.filter(b => b._id !== deleteModal.id))
      toast.success("Bedroom type deleted.")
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
            icon={<BedDouble className="h-4 w-4" />}
            title="Bedroom Types"
            count={bedrooms.length}
            accent="text-sky-500"
          />

          {/* ── Add Bar ──────────────────────────────────────────────────── */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2">
            <div className="relative w-28 shrink-0">
              <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
              <input
                type="number"
                min={0}
                placeholder="Count"
                value={countInput}
                onChange={e => setCountInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAdd()}
                className="w-full pl-7 pr-2 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition"
              />
            </div>
            <input
              type="text"
              placeholder="Label  e.g. Studio, 6 Bedrooms…"
              value={labelInput}
              onChange={e => setLabelInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400 transition"
            />
            <button
              onClick={handleAdd}
              disabled={isAdding}
              className="shrink-0 px-3 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-700 disabled:opacity-50 transition"
            >
              {isAdding ? "Adding…" : "Add"}
            </button>
          </div>

          <SearchBar
            value={searchInput}
            onChange={setSearchInput}
            placeholder="Search bedroom types…"
          />

          <ul className="divide-y divide-slate-100">
            {isLoading ? (
              <LoadingList />
            ) : bedrooms.length === 0 ? (
              <EmptyList icon={BedDouble} label="No bedroom types yet" />
            ) : (
              bedrooms.map(b => (
                <ListItem key={b._id}>
                  {editState?.id === b._id ? (
                    /* ── Inline edit ─────────────────────────────────────── */
                    <div className="flex items-center gap-2 flex-1">
                      <div className="relative w-24 shrink-0">
                        <Hash className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                        <input
                          type="number"
                          min={0}
                          placeholder="0"
                          value={editState.count}
                          onChange={e => setEditState(prev => prev ? { ...prev, count: e.target.value } : null)}
                          onKeyDown={e => e.key === "Enter" && handleEditSave()}
                          className="w-full pl-6 pr-2 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400"
                        />
                      </div>
                      <input
                        type="text"
                        value={editState.label}
                        onChange={e => setEditState(prev => prev ? { ...prev, label: e.target.value } : null)}
                        onKeyDown={e => {
                          if (e.key === "Enter") handleEditSave()
                          if (e.key === "Escape") setEditState(null)
                        }}
                        autoFocus
                        className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400"
                      />
                      <button
                        onClick={handleEditSave}
                        disabled={isSaving}
                        className="px-3 py-1.5 text-xs rounded-lg bg-slate-900 text-white font-medium hover:bg-slate-700 disabled:opacity-50 transition"
                      >
                        {isSaving ? "Saving…" : "Save"}
                      </button>
                      <button
                        onClick={() => setEditState(null)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-sky-50 ring-1 ring-sky-200 text-sky-700 text-sm font-semibold shrink-0">
                          {b.count}
                        </span>
                        <span className="text-sm font-medium text-slate-800">{b.label}</span>
                      </div>
                      <RowActions
                        onEdit={() => setEditState({ id: b._id, count: String(b.count), label: b.label })}
                        onDelete={() => setDeleteModal({ isOpen: true, id: b._id, name: b.label })}
                      />
                    </>
                  )}
                </ListItem>
              ))
            )}
          </ul>
        </Card>

        <p className="mt-3 text-xs text-slate-400 px-1">
          * Count is optional — leave blank to default to 0. Rows sort by count automatically.
        </p>
      </div>

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Bedroom Type"
        description="Are you sure? This may affect existing listings."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(EMPTY_DELETE)}
      />
    </>
  )
}