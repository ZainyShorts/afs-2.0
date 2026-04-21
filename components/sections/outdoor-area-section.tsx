"use client"

import { useState, useEffect, useRef } from "react"
import { TreePalm, Plus, Pencil, Trash2, Search } from "lucide-react"
import { toast }    from "sonner"
import { Button }   from "@/components/ui/button"
import { Input }    from "@/components/ui/input"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useOutdoorAreas }         from "@/hooks/useOutdoorAreas"
import { useLocalDebounce }        from "@/lib/useLocalDebounce"
import {
  Card, ErrorBanner, Pagination,
  Th, Td, LoadingTr, EmptyTr,
} from "@/components/ui/ui-primitives"
import type { OutdoorAreaDoc, OutdoorAreaType } from "@/lib/models/outdoor-areas"

// ─── Types ────────────────────────────────────────────────────────────────────

type TabType = "balcony" | "terrace"

interface InlineFormProps {
  type:        TabType
  onSave:      (name: string) => Promise<void>
  onCancel:    () => void
  initialName?: string
  isEdit?:     boolean
}

// ─── Tab config ───────────────────────────────────────────────────────────────

const TABS: { id: TabType; label: string; emoji: string; color: string; bg: string }[] = [
  {
    id:    "balcony",
    label: "Balcony",
    emoji: "🏠",
    color: "text-sky-700",
    bg:    "bg-sky-50 ring-sky-200",
  },
  {
    id:    "terrace",
    label: "Terrace",
    emoji: "🌿",
    color: "text-emerald-700",
    bg:    "bg-emerald-50 ring-emerald-200",
  },
]

// ─── Inline form (add / edit) ─────────────────────────────────────────────────

function InlineForm({ type, onSave, onCancel, initialName = "", isEdit = false }: InlineFormProps) {
  const [name,   setName]   = useState(initialName)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  const handleSubmit = async () => {
    const trimmed = name.trim()
    if (!trimmed) { toast.error("Name cannot be empty."); return }
    setSaving(true)
    try {
      await onSave(trimmed)
    } finally {
      setSaving(false)
    }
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
        placeholder={`${isEdit ? "Edit" : "New"} ${type} name…`}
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

// ─── Single-type panel ────────────────────────────────────────────────────────

function OutdoorPanel({
  type,
  areas,
  loading,
  onCreate,
  onUpdate,
  onDelete,
}: {
  type:     TabType
  areas:    OutdoorAreaDoc[]
  loading:  boolean
  onCreate: (name: string, type: OutdoorAreaType) => Promise<void>
  onUpdate: (id: string, name: string, type: OutdoorAreaType) => Promise<void>
  onDelete: (id: string, name: string) => void
}) {
  const [showAdd,  setShowAdd]  = useState(false)
  const [editId,   setEditId]   = useState<string | null>(null)

  const filtered = areas.filter(a => a.type === type)
  const tab      = TABS.find(t => t.id === type)!

  return (
    <Card>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="text-lg">{tab.emoji}</span>
          <div>
            <p className="text-sm font-semibold text-slate-800">{tab.label}</p>
            <p className="text-xs text-slate-400">{filtered.length} {filtered.length === 1 ? "entry" : "entries"}</p>
          </div>
        </div>
        <Button
          size="sm"
          onClick={() => { setShowAdd(true); setEditId(null) }}
          disabled={showAdd}
          className="h-7 text-xs gap-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
        >
          <Plus className="h-3 w-3" />Add
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              <Th>Name</Th>
              <Th>Type</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <LoadingTr cols={3} />
            ) : filtered.length === 0 ? (
              <EmptyTr cols={3} icon={TreePalm} label={`No ${tab.label.toLowerCase()} entries yet.`} />
            ) : (
              filtered.map(area => (
                <tr key={area._id} className="hover:bg-slate-50/60 transition-colors">
                  {editId === area._id ? (
                    <td colSpan={3} className="p-0">
                      <InlineForm
                        type={type}
                        initialName={area.name}
                        isEdit
                        onSave={async name => {
                          await onUpdate(area._id!, name, type)
                          setEditId(null)
                        }}
                        onCancel={() => setEditId(null)}
                      />
                    </td>
                  ) : (
                    <>
                      <Td>
                        <span className="text-sm font-medium text-slate-700">{area.name}</span>
                      </Td>
                      <Td>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md ring-1 text-xs font-medium ${tab.bg} ${tab.color}`}>
                          {tab.emoji} {tab.label}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost" size="sm"
                            onClick={() => { setEditId(area._id!); setShowAdd(false) }}
                            className="text-slate-600 hover:bg-slate-100 gap-1 h-7 text-xs rounded-lg"
                          >
                            <Pencil className="h-3 w-3" />Edit
                          </Button>
                          <Button
                            variant="ghost" size="sm"
                            onClick={() => onDelete(area._id!, area.name)}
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

      {/* Inline add form */}
      {showAdd && (
        <InlineForm
          type={type}
          onSave={async name => {
            await onCreate(name, type)
            setShowAdd(false)
          }}
          onCancel={() => setShowAdd(false)}
        />
      )}
    </Card>
  )
}

// ─── Main section ─────────────────────────────────────────────────────────────

export function OutdoorAreaSection() {
  const [search,      setSearch]      = useState("")
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, id: "", name: "" })
  const [isDeleting,  setIsDeleting]  = useState(false)

  const dSearch = useLocalDebounce(search, 350)
  const { areas, loading, error, fetchAreas, createArea, updateArea, deleteArea } = useOutdoorAreas()

  const fetchRef = useRef(fetchAreas)
  useEffect(() => { fetchRef.current = fetchAreas }, [fetchAreas])

  useEffect(() => {
    fetchRef.current({ search: dSearch || undefined })
  }, [dSearch])

  // ── CRUD handlers ─────────────────────────────────────────────────────────

  const handleCreate = async (name: string, type: OutdoorAreaType) => {
    try {
      await createArea({ name, type })
      toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} "${name}" added successfully.`)
    } catch (e: any) {
      toast.error(e.message ?? "Failed to create entry.")
      throw e
    }
  }

  const handleUpdate = async (id: string, name: string, type: OutdoorAreaType) => {
    try {
      await updateArea(id, { name, type })
      toast.success(`Updated to "${name}" successfully.`)
    } catch (e: any) {
      toast.error(e.message ?? "Failed to update entry.")
      throw e
    }
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteArea(deleteModal.id)
      toast.success(`"${deleteModal.name}" deleted.`)
      setDeleteModal({ isOpen: false, id: "", name: "" })
    } catch (e: any) {
      toast.error(e.message ?? "Failed to delete entry.")
    } finally {
      setIsDeleting(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10 bg-white border-slate-200 rounded-xl"
          />
        </div>
        {!loading && (
          <span className="text-xs text-slate-400">
            {areas.length} {areas.length === 1 ? "entry" : "entries"}
          </span>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {/* Two panels side-by-side on lg+ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {TABS.map(tab => (
          <OutdoorPanel
            key={tab.id}
            type={tab.id}
            areas={areas}
            loading={loading}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
            onDelete={(id, name) => setDeleteModal({ isOpen: true, id, name })}
          />
        ))}
      </div>

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Entry?"
        description={`Delete "${deleteModal.name}"? This cannot be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, id: "", name: "" })}
      />
    </>
  )
}