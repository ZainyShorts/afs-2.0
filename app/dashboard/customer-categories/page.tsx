"use client"

import { useState, useEffect, useCallback } from "react"
import { Plus, Trash2, Tag, Layers, Search, Loader2, Pencil, X, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sidebar } from "@/components/sidebar"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce } from "@/hooks/useDebounce"
import { toast } from "sonner"

// ─── Types ────────────────────────────────────────────────────────
interface Item {
  _id: string
  name: string
  createdAt: string
  updatedAt: string
}

type EntityType = "customer-master-category" | "customer-sub-category"

interface DeleteModalState {
  isOpen: boolean
  id: string
  name: string
  type: EntityType
}

interface EditState {
  id: string
  value: string
}

const EMPTY_DELETE: DeleteModalState = {
  isOpen: false,
  id: "",
  name: "",
  type: "customer-master-category",
}

// ─── API helpers ──────────────────────────────────────────────────
async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? "Something went wrong.")
  return (json.data ?? json) as T
}

const ENTITY_ENDPOINT: Record<EntityType, string> = {
  "customer-master-category": "customer-master-categories",
  "customer-sub-category":    "customer-sub-categories",
}

// ─── Reusable section component ───────────────────────────────────
interface SectionProps {
  title: string
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  count: number
  items: Item[]
  isLoading: boolean
  addInput: string
  searchInput: string
  isAdding: boolean
  editState: EditState | null
  isSavingEdit: boolean
  onAddInputChange: (v: string) => void
  onSearchChange: (v: string) => void
  onAdd: () => void
  onDeleteClick: (item: Item) => void
  onEditStart: (item: Item) => void
  onEditChange: (v: string) => void
  onEditSave: () => void
  onEditCancel: () => void
  placeholder: string
  searchPlaceholder: string
}

function ItemSection({
  title,
  icon,
  iconBg,
  iconColor,
  count,
  items,
  isLoading,
  addInput,
  searchInput,
  isAdding,
  editState,
  isSavingEdit,
  onAddInputChange,
  onSearchChange,
  onAdd,
  onDeleteClick,
  onEditStart,
  onEditChange,
  onEditSave,
  onEditCancel,
  placeholder,
  searchPlaceholder,
}: SectionProps) {
  const safeItems = Array.isArray(items) ? items : []

  return (
    <section className="bg-white rounded-xl border border-border shadow-sm overflow-hidden flex flex-col">

      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border bg-muted/30">
        <div className={`h-8 w-8 rounded-lg ${iconBg} flex items-center justify-center flex-shrink-0`}>
          <span className={iconColor}>{icon}</span>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">{count} added</p>
        </div>
      </div>

      {/* Add input */}
      <div className="px-5 py-4 border-b border-border space-y-2">
        <div className="flex gap-2">
          <Input
            placeholder={placeholder}
            value={addInput}
            onChange={(e) => onAddInputChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onAdd()}
            className="bg-muted/30 text-sm"
            disabled={isAdding}
          />
          <Button
            onClick={onAdd}
            size="sm"
            disabled={isAdding || !addInput.trim()}
            className="flex-shrink-0 flex items-center gap-1.5"
          >
            {isAdding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            Add
          </Button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={searchPlaceholder}
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            className="bg-muted/30 text-sm pl-8"
          />
          {searchInput && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <ul className="divide-y divide-border max-h-80 overflow-y-auto flex-1">
        {isLoading ? (
          <li className="flex items-center justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </li>
        ) : safeItems.length === 0 ? (
          <li className="flex flex-col items-center justify-center py-10 px-4 text-center">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center mb-3">
              <span className="text-muted-foreground">{icon}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {searchInput ? "No results found." : `No ${title.toLowerCase()} added yet.`}
            </p>
            {!searchInput && (
              <p className="text-xs text-muted-foreground/70 mt-0.5">
                Type a name above and press Add
              </p>
            )}
          </li>
        ) : (
          safeItems.map((item) => (
            <li
              key={item._id}
              className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors group"
            >
              {editState?.id === item._id ? (
                /* ── Inline edit ── */
                <div className="flex items-center gap-2 flex-1">
                  <Input
                    value={editState.value}
                    onChange={(e) => onEditChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onEditSave()
                      if (e.key === "Escape") onEditCancel()
                    }}
                    autoFocus
                    className="h-7 text-sm py-0"
                    disabled={isSavingEdit}
                  />
                  <button
                    onClick={onEditSave}
                    disabled={isSavingEdit || !editState.value.trim()}
                    className="p-1 rounded hover:bg-green-50 text-green-600 disabled:opacity-40"
                    aria-label="Save"
                  >
                    {isSavingEdit ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    onClick={onEditCancel}
                    className="p-1 rounded hover:bg-muted text-muted-foreground"
                    aria-label="Cancel"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                /* ── Display row ── */
                <>
                  <span className="text-sm text-foreground truncate">{item.name}</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => onEditStart(item)}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      aria-label="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onDeleteClick(item)}
                      className="p-1 rounded hover:bg-red-50 text-red-500"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))
        )}
      </ul>
    </section>
  )
}

// ─── Page ─────────────────────────────────────────────────────────
export default function CustomerCategoriesPage() {

  // ── Add inputs
  const [masterInput, setMasterInput] = useState("")
  const [subInput,    setSubInput]    = useState("")

  // ── Search inputs
  const [masterSearch, setMasterSearch] = useState("")
  const [subSearch,    setSubSearch]    = useState("")

  // ── Debounced search values
  const debouncedMasterSearch = useDebounce(masterSearch, 350)
  const debouncedSubSearch    = useDebounce(subSearch,    350)

  // ── Data
  const [masterCategories, setMasterCategories] = useState<Item[]>([])
  const [subCategories,    setSubCategories]    = useState<Item[]>([])

  // ── Loading states
  const [masterLoading,    setMasterLoading]    = useState(true)
  const [subLoading,       setSubLoading]       = useState(true)
  const [isAddingMaster,   setIsAddingMaster]   = useState(false)
  const [isAddingSub,      setIsAddingSub]      = useState(false)
  const [isDeleting,       setIsDeleting]       = useState(false)

  // ── Inline edit states
  const [masterEdit,      setMasterEdit]      = useState<EditState | null>(null)
  const [subEdit,         setSubEdit]         = useState<EditState | null>(null)
  const [isSavingMaster,  setIsSavingMaster]  = useState(false)
  const [isSavingSub,     setIsSavingSub]     = useState(false)

  // ── Delete modal
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>(EMPTY_DELETE)

  // ─── Generic fetch factory ────────────────────────────────────
  const makeFetcher = useCallback(
    (
      endpoint: string,
      setter: React.Dispatch<React.SetStateAction<Item[]>>,
      setLoading: React.Dispatch<React.SetStateAction<boolean>>
    ) =>
      async (search?: string) => {
        setLoading(true)
        try {
          const params = search ? `?search=${encodeURIComponent(search)}` : ""
          const data = await apiFetch<Item[]>(`/api/${endpoint}${params}`)
          setter(Array.isArray(data) ? data : [])
        } catch (err: unknown) {
          toast.error(
            err instanceof Error ? err.message : `Failed to load ${endpoint}.`
          )
          setter([])
        } finally {
          setLoading(false)
        }
      },
    []
  )

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchMaster = useCallback(
    makeFetcher("customer-master-categories", setMasterCategories, setMasterLoading),
    []
  )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fetchSub = useCallback(
    makeFetcher("customer-sub-categories", setSubCategories, setSubLoading),
    []
  )

  // ─── Initial loads ────────────────────────────────────────────
  useEffect(() => { fetchMaster() }, [fetchMaster])
  useEffect(() => { fetchSub()   }, [fetchSub])

  // ─── Re-fetch on debounced search ─────────────────────────────
  useEffect(() => {
    fetchMaster(debouncedMasterSearch || undefined)
  }, [debouncedMasterSearch, fetchMaster])

  useEffect(() => {
    fetchSub(debouncedSubSearch || undefined)
  }, [debouncedSubSearch, fetchSub])

  // ─── Add handler ──────────────────────────────────────────────
  async function handleAdd(
    type: EntityType,
    input: string,
    clearInput: () => void,
    setter: React.Dispatch<React.SetStateAction<Item[]>>,
    setAdding: React.Dispatch<React.SetStateAction<boolean>>
  ) {
    const name = input.trim()
    if (!name) return
    setAdding(true)
    try {
      const item = await apiFetch<Item>(`/api/${ENTITY_ENDPOINT[type]}`, {
        method: "POST",
        body: JSON.stringify({ name }),
      })
      setter((prev) => [item, ...(Array.isArray(prev) ? prev : [])])
      clearInput()
      toast.success(`${labelFor(type)} added.`)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : `Failed to add ${labelFor(type).toLowerCase()}.`
      )
    } finally {
      setAdding(false)
    }
  }

  // ─── Delete ───────────────────────────────────────────────────
  const openDeleteModal = (item: Item, type: EntityType) =>
    setDeleteModal({ isOpen: true, id: item._id, name: item.name, type })

  const handleDeleteConfirm = async () => {
  const { id, type } = deleteModal
  setIsDeleting(true)
  try {
    await apiFetch(`/api/${ENTITY_ENDPOINT[type]}/${id}`, { method: "DELETE" })
    const setterMap: Record<EntityType, React.Dispatch<React.SetStateAction<Item[]>>> = {
      "customer-master-category": setMasterCategories,
      "customer-sub-category":    setSubCategories,
    }
    setterMap[type]((prev) =>
      (Array.isArray(prev) ? prev : []).filter((i) => i._id !== id)
    )
    toast.success(`${labelFor(type)} deleted.`)
    setDeleteModal(EMPTY_DELETE)
  } catch (err: unknown) {
    // Close modal first so the toast is clearly visible
    setDeleteModal(EMPTY_DELETE)
    toast.error(err instanceof Error ? err.message : "Failed to delete.", {
      description: "Remove it from all contacts before deleting.",
      duration: 5000,
    })
  } finally {
    setIsDeleting(false)
  }
}

  // ─── Edit ─────────────────────────────────────────────────────
  async function handleEditSave(type: EntityType) {
    const editMap: Record<EntityType, EditState | null> = {
      "customer-master-category": masterEdit,
      "customer-sub-category":    subEdit,
    }
    const setLoadingMap: Record<EntityType, React.Dispatch<React.SetStateAction<boolean>>> = {
      "customer-master-category": setIsSavingMaster,
      "customer-sub-category":    setIsSavingSub,
    }
    const setEditMap: Record<EntityType, React.Dispatch<React.SetStateAction<EditState | null>>> = {
      "customer-master-category": setMasterEdit,
      "customer-sub-category":    setSubEdit,
    }
    const setterMap: Record<EntityType, React.Dispatch<React.SetStateAction<Item[]>>> = {
      "customer-master-category": setMasterCategories,
      "customer-sub-category":    setSubCategories,
    }

    const editState = editMap[type]
    if (!editState?.value.trim()) return

    setLoadingMap[type](true)
    try {
      const updated = await apiFetch<Item>(
        `/api/${ENTITY_ENDPOINT[type]}/${editState.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ name: editState.value.trim() }),
        }
      )
      setterMap[type]((prev) =>
        (Array.isArray(prev) ? prev : []).map((item) =>
          item._id === updated._id ? updated : item
        )
      )
      toast.success(`${labelFor(type)} updated.`)
      setEditMap[type](null)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update.")
    } finally {
      setLoadingMap[type](false)
    }
  }

  // ─── Render ───────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8 max-w-5xl">

          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Customer Categories
            </h1>
            <p className="text-muted-foreground mt-1">
              Add and manage master and sub categories for customers
            </p>
          </div>

          {/* Two-column grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* ── Customer Master Category ── */}
            <ItemSection
              title="Customer Master Category"
              icon={<Tag className="h-4 w-4" />}
              iconBg="bg-blue-100"
              iconColor="text-blue-600"
              count={masterCategories.length}
              items={masterCategories}
              isLoading={masterLoading}
              addInput={masterInput}
              searchInput={masterSearch}
              isAdding={isAddingMaster}
              editState={masterEdit}
              isSavingEdit={isSavingMaster}
              onAddInputChange={setMasterInput}
              onSearchChange={setMasterSearch}
              onAdd={() =>
                handleAdd(
                  "customer-master-category",
                  masterInput,
                  () => setMasterInput(""),
                  setMasterCategories,
                  setIsAddingMaster
                )
              }
              onDeleteClick={(item) => openDeleteModal(item, "customer-master-category")}
              onEditStart={(item) => setMasterEdit({ id: item._id, value: item.name })}
              onEditChange={(v) =>
                setMasterEdit((prev) => (prev ? { ...prev, value: v } : null))
              }
              onEditSave={() => handleEditSave("customer-master-category")}
              onEditCancel={() => setMasterEdit(null)}
              placeholder="e.g. Retail"
              searchPlaceholder="Search master categories…"
            />

            {/* ── Customer Sub Category ── */}
            <ItemSection
              title="Customer Sub Category"
              icon={<Layers className="h-4 w-4" />}
              iconBg="bg-violet-100"
              iconColor="text-violet-600"
              count={subCategories.length}
              items={subCategories}
              isLoading={subLoading}
              addInput={subInput}
              searchInput={subSearch}
              isAdding={isAddingSub}
              editState={subEdit}
              isSavingEdit={isSavingSub}
              onAddInputChange={setSubInput}
              onSearchChange={setSubSearch}
              onAdd={() =>
                handleAdd(
                  "customer-sub-category",
                  subInput,
                  () => setSubInput(""),
                  setSubCategories,
                  setIsAddingSub
                )
              }
              onDeleteClick={(item) => openDeleteModal(item, "customer-sub-category")}
              onEditStart={(item) => setSubEdit({ id: item._id, value: item.name })}
              onEditChange={(v) =>
                setSubEdit((prev) => (prev ? { ...prev, value: v } : null))
              }
              onEditSave={() => handleEditSave("customer-sub-category")}
              onEditCancel={() => setSubEdit(null)}
              placeholder="e.g. Walk-in"
              searchPlaceholder="Search sub categories…"
            />

          </div>
        </div>
      </main>

      {/* ── Delete confirmation modal ── */}
      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title={`Delete ${labelFor(deleteModal.type)}`}
        description={`Are you sure you want to delete this ${deleteModal.type.replace(/-/g, " ")}? This action cannot be undone.`}
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(EMPTY_DELETE)}
      />
    </div>
  )
}

// ─── Helpers ──────────────────────────────────────────────────────
function labelFor(type: EntityType): string {
  return {
    "customer-master-category": "Customer Master Category",
    "customer-sub-category":    "Customer Sub Category",
  }[type]
}