"use client"

import { useState, useEffect, useRef } from "react"
import { Sofa, Plus, Pencil, Trash2, Search } from "lucide-react"
import { toast }   from "sonner"
import { Button }  from "@/components/ui/button"
import { Input }   from "@/components/ui/input"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useFurnishedStatus }      from "@/hooks/useFurnishedStatus"
import { useLocalDebounce }        from "@/lib/useLocalDebounce"
import {
  Card, ErrorBanner, Pagination,
  Th, Td, LoadingTr, EmptyTr,
} from "@/components/ui/ui-primitives"

// ─── Inline form ──────────────────────────────────────────────────────────────

function InlineForm({
  onSave,
  onCancel,
  initialName = "",
  isEdit      = false,
}: {
  onSave:       (name: string) => Promise<void>
  onCancel:     () => void
  initialName?: string
  isEdit?:      boolean
}) {
  const [name,   setName]   = useState(initialName)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const handleSubmit = async () => {
    const trimmed = name.trim()
    if (!trimmed) { toast.error("Name cannot be empty."); return }
    setSaving(true)
    try { await onSave(trimmed) }
    finally { setSaving(false) }
  }

  return (
    <div className="flex items-center gap-2 px-4 py-3 bg-slate-50 border-t border-slate-100">
      <Input
        ref={inputRef}
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter")  handleSubmit()
          if (e.key === "Escape") onCancel()
        }}
        placeholder={`${isEdit ? "Edit" : "New"} furnished status…`}
        className="h-8 text-sm bg-white border-slate-200 rounded-lg max-w-xs"
        disabled={saving}
      />
      <Button
        size="sm"
        onClick={handleSubmit}
        disabled={saving || !name.trim()}
        className="h-8 text-xs bg-slate-800 hover:bg-slate-700 text-white rounded-lg px-3"
      >
        {saving ? "Saving…" : isEdit ? "Update" : "Add"}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={onCancel}
        disabled={saving}
        className="h-8 text-xs rounded-lg"
      >
        Cancel
      </Button>
    </div>
  )
}

// ─── Main section ─────────────────────────────────────────────────────────────

export function FurnishedStatusSection() {
  const [search,      setSearch]      = useState("")
  const [page,        setPage]        = useState(1)
  const [showAdd,     setShowAdd]     = useState(false)
  const [editId,      setEditId]      = useState<string | null>(null)
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: "", name: "" })
  const [isDeleting,  setIsDeleting]  = useState(false)

  const dSearch = useLocalDebounce(search, 350)
  const {
    statuses, pagination, loading, error,
    fetchStatuses, createStatus, updateStatus, deleteStatus,
  } = useFurnishedStatus()

  const fetchRef = useRef(fetchStatuses)
  useEffect(() => { fetchRef.current = fetchStatuses }, [fetchStatuses])

  useEffect(() => {
    fetchRef.current({ search: dSearch || undefined }, page)
  }, [dSearch, page])

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCreate = async (name: string) => {
    try {
      await createStatus({ name })
      toast.success(`"${name}" added successfully.`)
      setShowAdd(false)
    } catch (e: any) {
      toast.error(e.message ?? "Failed to add status.")
      throw e
    }
  }

  const handleUpdate = async (id: string, name: string) => {
    try {
      await updateStatus(id, { name })
      toast.success(`Updated to "${name}" successfully.`)
      setEditId(null)
    } catch (e: any) {
      toast.error(e.message ?? "Failed to update status.")
      throw e
    }
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteStatus(deleteModal.id)
      toast.success(`"${deleteModal.name}" deleted.`)
      setDeleteModal({ isOpen: false, id: "", name: "" })
    } catch (e: any) {
      toast.error(e.message ?? "Failed to delete status.")
    } finally {
      setIsDeleting(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search statuses…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="pl-10 bg-white border-slate-200 rounded-xl"
          />
        </div>
        <div className="flex items-center gap-3 sm:ml-auto">
          {!loading && (
            <span className="text-xs text-slate-400">
              {pagination.total} {pagination.total === 1 ? "status" : "statuses"}
            </span>
          )}
          <Button
            onClick={() => { setShowAdd(true); setEditId(null) }}
            disabled={showAdd}
            className="gap-2 bg-slate-800 hover:bg-slate-700 text-white shadow-sm rounded-xl"
          >
            <Plus className="h-4 w-4" />Add Status
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <Th>#</Th>
                <Th>Status Name</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <LoadingTr cols={3} />
              ) : statuses.length === 0 ? (
                <EmptyTr cols={3} icon={Sofa} label="No furnished statuses yet." />
              ) : (
                statuses.map((s, idx) => (
                  <tr key={s._id} className="hover:bg-slate-50/60 transition-colors">
                    {editId === s._id ? (
                      <td colSpan={3} className="p-0">
                        <InlineForm
                          initialName={s.name}
                          isEdit
                          onSave={name => handleUpdate(s._id!, name)}
                          onCancel={() => setEditId(null)}
                        />
                      </td>
                    ) : (
                      <>
                        <Td>
                          <span className="text-xs text-slate-400 font-mono">
                            {(page - 1) * pagination.limit + idx + 1}
                          </span>
                        </Td>
                        <Td>
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-lg bg-amber-50 ring-1 ring-amber-200 flex items-center justify-center shrink-0">
                              <Sofa className="h-3.5 w-3.5 text-amber-600" />
                            </div>
                            <span className="text-sm font-medium text-slate-700">{s.name}</span>
                          </div>
                        </Td>
                        <Td>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost" size="sm"
                              onClick={() => { setEditId(s._id!); setShowAdd(false) }}
                              className="text-slate-600 hover:bg-slate-100 gap-1 h-7 text-xs rounded-lg"
                            >
                              <Pencil className="h-3 w-3" />Edit
                            </Button>
                            <Button
                              variant="ghost" size="sm"
                              onClick={() => setDeleteModal({ isOpen: true, id: s._id!, name: s.name })}
                              className="text-red-500 hover:bg-red-50 gap-1 h-7 text-xs rounded-lg"
                            >
                              <Trash2 className="h-3 w-3" />Delete
                            </Button>
                          </div>
                        </Td>
                      </>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Inline add row */}
        {showAdd && (
          <InlineForm
            onSave={handleCreate}
            onCancel={() => setShowAdd(false)}
          />
        )}
      </Card>

      {!loading && pagination.pages > 1 && (
        <Pagination
          page={page} pages={pagination.pages} total={pagination.total}
          onPrev={() => setPage(p => Math.max(1, p - 1))}
          onNext={() => setPage(p => Math.min(pagination.pages, p + 1))}
        />
      )}

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Status?"
        description={`Delete "${deleteModal.name}"? This cannot be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, id: "", name: "" })}
      />
    </>
  )
}