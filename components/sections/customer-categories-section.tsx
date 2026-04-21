"use client"

import { useState, useEffect, useCallback } from "react"
import { Tag, Layers, Users, Shield, ChevronRight } from "lucide-react"
import { toast } from "sonner"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce }            from "@/hooks/useDebounce"
import { apiFetch }               from "@/lib/api"
import type { Item, EditState }   from "@/lib/types"
import {
  Card, CardHeader, AddBar, SearchBar,
  ListItem, InlineEdit, RowActions,
  EmptyList, LoadingList,
} from "@/components/ui/ui-primitives"

// ─── Types ────────────────────────────────────────────────────────────────────

type EntityType =
  | "customer-segment"
  | "customer-master-category"
  | "customer-sub-category"
  | "customer-role"

const ENDPOINTS: Record<EntityType, string> = {
  "customer-segment":          "customer-segments",
  "customer-master-category":  "customer-master-categories",
  "customer-sub-category":     "customer-sub-categories",
  "customer-role":             "customer-roles",
}

interface DeleteState {
  isOpen: boolean
  id:     string
  name:   string
  type:   EntityType
}

const EMPTY_DELETE: DeleteState = {
  isOpen: false, id: "", name: "", type: "customer-segment",
}

// ─── Selectable list item ─────────────────────────────────────────────────────

interface SelectableItemProps {
  item:        Item
  isSelected:  boolean
  onSelect:    () => void
  editState:   EditState | null
  isSaving:    boolean
  onEditStart: () => void
  onEditChange:(v: string) => void
  onEditSave:  () => void
  onEditCancel:() => void
  onDelete:    () => void
}

function SelectableItem({
  item, isSelected, onSelect,
  editState, isSaving,
  onEditStart, onEditChange, onEditSave, onEditCancel,
  onDelete,
}: SelectableItemProps) {
  if (editState?.id === item._id) {
    return (
      <ListItem>
        <InlineEdit
          state={editState}
          isSaving={isSaving}
          onChange={onEditChange}
          onSave={onEditSave}
          onCancel={onEditCancel}
        />
      </ListItem>
    )
  }

  return (
    <ListItem>
      <button
        type="button"
        onClick={onSelect}
        className={`
          flex-1 text-left text-sm px-1.5 py-0.5 rounded transition-all
          ${isSelected
            ? "text-sky-700 font-semibold"
            : "text-slate-700 hover:text-slate-900"
          }
        `}
      >
        <span className="flex items-center gap-1.5">
          {item.name}
          {isSelected && (
            <ChevronRight className="h-3 w-3 text-sky-400 shrink-0" />
          )}
        </span>
      </button>
      <RowActions onEdit={onEditStart} onDelete={onDelete} />
    </ListItem>
  )
}

// ─── Panel component ──────────────────────────────────────────────────────────

interface PanelProps {
  type:          EntityType
  title:         string
  icon:          React.ReactNode
  accent:        string
  placeholder:   string
  items:         Item[]
  isLoading:     boolean
  input:         string
  setInput:      (v: string) => void
  search:        string
  setSearch:     (v: string) => void
  isAdding:      boolean
  onAdd:         () => void
  editState:     EditState | null
  isSaving:      boolean
  onEditStart:   (item: Item) => void
  onEditChange:  (v: string) => void
  onEditSave:    () => void
  onEditCancel:  () => void
  onDelete:      (item: Item) => void
  // cascade selection
  selectedId?:   string | null
  onSelect?:     (item: Item | null) => void
  // locked state
  disabled?:     boolean
  disabledHint?: string
  // empty label
  emptyLabel?:   string
  emptySub?:     string
}

function CategoryPanel({
  type, title, icon, accent, placeholder,
  items, isLoading,
  input, setInput,
  search, setSearch,
  isAdding, onAdd,
  editState, isSaving,
  onEditStart, onEditChange, onEditSave, onEditCancel,
  onDelete,
  selectedId, onSelect,
  disabled, disabledHint,
  emptyLabel, emptySub,
}: PanelProps) {
  return (
    <Card>
      <CardHeader icon={icon} title={title} count={disabled ? undefined : items.length} accent={accent} />

      {disabled ? (
        <div className="px-4 py-10 flex flex-col items-center gap-2 text-center">
          <span className="text-2xl">←</span>
          <p className="text-sm text-slate-400">{disabledHint}</p>
        </div>
      ) : (
        <>
          <AddBar
            value={input}
            onChange={setInput}
            onAdd={onAdd}
            isAdding={isAdding}
            placeholder={placeholder}
          />
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={`Search ${title.toLowerCase()}…`}
          />
          <ul className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto">
            {isLoading ? (
              <LoadingList />
            ) : items.length === 0 ? (
              <EmptyList
                icon={Tag}
                label={emptyLabel ?? `No ${title.toLowerCase()} yet`}
                sub={emptySub ?? "Type a name above and press Add"}
              />
            ) : onSelect ? (
              items.map(item => (
                <SelectableItem
                  key={item._id}
                  item={item}
                  isSelected={selectedId === item._id}
                  onSelect={() => onSelect(selectedId === item._id ? null : item)}
                  editState={editState?.id === item._id ? editState : null}
                  isSaving={isSaving}
                  onEditStart={() => onEditStart(item)}
                  onEditChange={onEditChange}
                  onEditSave={onEditSave}
                  onEditCancel={onEditCancel}
                  onDelete={() => onDelete(item)}
                />
              ))
            ) : (
              items.map(item => (
                <ListItem key={item._id}>
                  {editState?.id === item._id ? (
                    <InlineEdit
                      state={editState}
                      isSaving={isSaving}
                      onChange={onEditChange}
                      onSave={onEditSave}
                      onCancel={onEditCancel}
                    />
                  ) : (
                    <>
                      <span className="text-sm text-slate-700">{item.name}</span>
                      <RowActions
                        onEdit={() => onEditStart(item)}
                        onDelete={() => onDelete(item)}
                      />
                    </>
                  )}
                </ListItem>
              ))
            )}
          </ul>
        </>
      )}
    </Card>
  )
}

// ─── Panel state hook ─────────────────────────────────────────────────────────
//
// parentId semantics:
//   undefined  →  no filter (segments panel)
//   null       →  no parent selected yet, skip fetch entirely
//   string     →  fetch filtered by this parent

function usePanelState(
  type:          EntityType,
  debouncedSearch: string,
  parentId?:     string | null,
  getExtraBody?: () => Record<string, string>
) {
  const [items,     setItems]     = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(parentId !== null)
  const [input,     setInput]     = useState("")
  const [search,    setSearch]    = useState("")
  const [isAdding,  setIsAdding]  = useState(false)
  const [editState, setEditState] = useState<EditState | null>(null)
  const [isSaving,  setIsSaving]  = useState(false)

  const fetchItems = useCallback(async (q?: string) => {
    if (parentId === null) {
      setItems([])
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      if (q)        params.set("search",   q)
      if (parentId) params.set("parentId", parentId)
      const qs   = params.toString()
      const data = await apiFetch<Item[]>(
        `/api/${ENDPOINTS[type]}${qs ? `?${qs}` : ""}`
      )
      setItems(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load.")
      setItems([])
    } finally {
      setIsLoading(false)
    }
  }, [type, parentId])

  // Re-fetch whenever parent changes or debounced search changes
  useEffect(() => { fetchItems() },                              [fetchItems])
  useEffect(() => { fetchItems(debouncedSearch || undefined) },  [debouncedSearch, fetchItems])

  const handleAdd = async () => {
    const name = input.trim()
    if (!name) return
    setIsAdding(true)
    try {
      const extra = getExtraBody?.() ?? {}
      const item  = await apiFetch<Item>(`/api/${ENDPOINTS[type]}`, {
        method: "POST",
        body:   JSON.stringify({ name, ...extra }),
      })
      setItems(prev => [item, ...(Array.isArray(prev) ? prev : [])])
      setInput("")
      toast.success("Added.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAdding(false)
    }
  }

  const handleEditSave = async () => {
    if (!editState?.value.trim()) return
    setIsSaving(true)
    try {
      const updated = await apiFetch<Item>(
        `/api/${ENDPOINTS[type]}/${editState.id}`,
        { method: "PATCH", body: JSON.stringify({ name: editState.value.trim() }) }
      )
      setItems(prev =>
        (Array.isArray(prev) ? prev : []).map(i => i._id === updated._id ? updated : i)
      )
      toast.success("Updated.")
      setEditState(null)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsSaving(false)
    }
  }

  const removeItem = (id: string) =>
    setItems(prev => (Array.isArray(prev) ? prev : []).filter(i => i._id !== id))

  return {
    items, isLoading,
    input, setInput,
    search, setSearch,
    isAdding,
    editState, setEditState,
    isSaving,
    handleAdd,
    handleEditSave,
    removeItem,
  }
}

// ─── Breadcrumb trail ─────────────────────────────────────────────────────────

interface BreadcrumbProps {
  segment?:       Item | null
  masterCategory?:Item | null
  subCategory?:   Item | null
}

function Breadcrumb({ segment, masterCategory, subCategory }: BreadcrumbProps) {
  if (!segment && !masterCategory && !subCategory) return null

  return (
    <div className="flex items-center gap-1.5 flex-wrap text-xs mb-4">
      <span className="text-slate-400 font-medium">Viewing:</span>
      {segment && (
        <span className="bg-sky-50 text-sky-700 border border-sky-100 px-2 py-0.5 rounded-full font-medium">
          {segment.name}
        </span>
      )}
      {masterCategory && (
        <>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <span className="bg-violet-50 text-violet-700 border border-violet-100 px-2 py-0.5 rounded-full font-medium">
            {masterCategory.name}
          </span>
        </>
      )}
      {subCategory && (
        <>
          <ChevronRight className="h-3 w-3 text-slate-300" />
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full font-medium">
            {subCategory.name}
          </span>
        </>
      )}
    </div>
  )
}

// ─── CustomerHierarchySection ─────────────────────────────────────────────────

export function CustomerHierarchySection() {
  // Cascade selections — each drives the next panel's filter
  const [selectedSegment, setSelectedSegment] = useState<Item | null>(null)
  const [selectedMaster,  setSelectedMaster]  = useState<Item | null>(null)
  const [selectedSub,     setSelectedSub]     = useState<Item | null>(null)

  // Search states (local + passed to hook debounce)
  const [segSearch,    setSegSearch]    = useState("")
  const [masterSearch, setMasterSearch] = useState("")
  const [subSearch,    setSubSearch]    = useState("")
  const [roleSearch,   setRoleSearch]   = useState("")

  const dSeg    = useDebounce(segSearch,    350)
  const dMaster = useDebounce(masterSearch, 350)
  const dSub    = useDebounce(subSearch,    350)
  const dRole   = useDebounce(roleSearch,   350)

  const [deleteModal, setDeleteModal] = useState<DeleteState>(EMPTY_DELETE)
  const [isDeleting,  setIsDeleting]  = useState(false)

  // ── Panel hooks ─────────────────────────────────────────────────────────────

  const seg = usePanelState("customer-segment", dSeg)

  const master = usePanelState(
    "customer-master-category",
    dMaster,
    selectedSegment ? selectedSegment._id : null,
    () => ({
      segmentId:   selectedSegment!._id,
      segmentName: selectedSegment!.name,
    })
  )

  const sub = usePanelState(
    "customer-sub-category",
    dSub,
    selectedMaster ? selectedMaster._id : null,
    () => ({
      segmentId:          selectedSegment!._id,
      segmentName:        selectedSegment!.name,
      masterCategoryId:   selectedMaster!._id,
      masterCategoryName: selectedMaster!.name,
    })
  )

  const role = usePanelState(
    "customer-role",
    dRole,
    selectedSub ? selectedSub._id : null,
    () => ({
      segmentId:          selectedSegment!._id,
      segmentName:        selectedSegment!.name,
      masterCategoryId:   selectedMaster!._id,
      masterCategoryName: selectedMaster!.name,
      subCategoryId:      selectedSub!._id,
      subCategoryName:    selectedSub!.name,
    })
  )

  // ── Cascade handlers (clear downstream on upstream change) ──────────────────

  const handleSegmentSelect = (item: Item | null) => {
    setSelectedSegment(item)
    setSelectedMaster(null)
    setSelectedSub(null)
  }

  const handleMasterSelect = (item: Item | null) => {
    setSelectedMaster(item)
    setSelectedSub(null)
  }

  const handleSubSelect = (item: Item | null) => {
    setSelectedSub(item)
  }

  // ── Delete ──────────────────────────────────────────────────────────────────

  const handleDeleteConfirm = async () => {
    const { id, type } = deleteModal
    setIsDeleting(true)
    try {
      await apiFetch(`/api/${ENDPOINTS[type]}/${id}`, { method: "DELETE" })

      if      (type === "customer-segment")          { seg.removeItem(id);    if (selectedSegment?._id === id) handleSegmentSelect(null) }
      else if (type === "customer-master-category")  { master.removeItem(id); if (selectedMaster?._id  === id) handleMasterSelect(null)  }
      else if (type === "customer-sub-category")     { sub.removeItem(id);    if (selectedSub?._id     === id) handleSubSelect(null)      }
      else                                           { role.removeItem(id) }

      toast.success("Deleted.")
      setDeleteModal(EMPTY_DELETE)
    } catch (e: any) {
      setDeleteModal(EMPTY_DELETE)
      toast.error(e.message || "Failed to delete.", {
        description: "Remove linked records first.",
        duration: 5000,
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const openDelete = (type: EntityType) => (item: Item) =>
    setDeleteModal({ isOpen: true, id: item._id, name: item.name, type })

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <>
      <Breadcrumb
        segment={selectedSegment}
        masterCategory={selectedMaster}
        subCategory={selectedSub}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* 1 ── Customer Segments ──────────────────────────────────── */}
        <CategoryPanel
          type="customer-segment"
          title="Customer Segments"
          icon={<Users className="h-4 w-4" />}
          accent="text-sky-500"
          placeholder="e.g. Corporate…"
          items={seg.items}
          isLoading={seg.isLoading}
          input={seg.input}
          setInput={seg.setInput}
          search={seg.search}
          setSearch={v => { setSegSearch(v); seg.setSearch(v) }}
          isAdding={seg.isAdding}
          onAdd={seg.handleAdd}
          editState={seg.editState}
          isSaving={seg.isSaving}
          onEditStart={item => seg.setEditState({ id: item._id, value: item.name })}
          onEditChange={v => seg.setEditState(p => p ? { ...p, value: v } : null)}
          onEditSave={seg.handleEditSave}
          onEditCancel={() => seg.setEditState(null)}
          onDelete={openDelete("customer-segment")}
          selectedId={selectedSegment?._id}
          onSelect={handleSegmentSelect}
          emptyLabel="No segments yet"
          emptySub="Create your first customer segment"
        />

        {/* 2 ── Master Categories (filtered by segment) ────────────── */}
        <CategoryPanel
          type="customer-master-category"
          title="Master Categories"
          icon={<Tag className="h-4 w-4" />}
          accent="text-violet-500"
          placeholder="e.g. Retail…"
          items={master.items}
          isLoading={master.isLoading}
          input={master.input}
          setInput={master.setInput}
          search={master.search}
          setSearch={v => { setMasterSearch(v); master.setSearch(v) }}
          isAdding={master.isAdding}
          onAdd={master.handleAdd}
          editState={master.editState}
          isSaving={master.isSaving}
          onEditStart={item => master.setEditState({ id: item._id, value: item.name })}
          onEditChange={v => master.setEditState(p => p ? { ...p, value: v } : null)}
          onEditSave={master.handleEditSave}
          onEditCancel={() => master.setEditState(null)}
          onDelete={openDelete("customer-master-category")}
          selectedId={selectedMaster?._id}
          onSelect={handleMasterSelect}
          disabled={!selectedSegment}
          disabledHint="Select a Customer Segment to view master categories"
          emptyLabel="No master categories yet"
          emptySub={`Add categories under "${selectedSegment?.name}"`}
        />

        {/* 3 ── Sub Categories (filtered by master) ───────────────── */}
        <CategoryPanel
          type="customer-sub-category"
          title="Sub Categories"
          icon={<Layers className="h-4 w-4" />}
          accent="text-emerald-500"
          placeholder="e.g. Walk-in…"
          items={sub.items}
          isLoading={sub.isLoading}
          input={sub.input}
          setInput={sub.setInput}
          search={sub.search}
          setSearch={v => { setSubSearch(v); sub.setSearch(v) }}
          isAdding={sub.isAdding}
          onAdd={sub.handleAdd}
          editState={sub.editState}
          isSaving={sub.isSaving}
          onEditStart={item => sub.setEditState({ id: item._id, value: item.name })}
          onEditChange={v => sub.setEditState(p => p ? { ...p, value: v } : null)}
          onEditSave={sub.handleEditSave}
          onEditCancel={() => sub.setEditState(null)}
          onDelete={openDelete("customer-sub-category")}
          selectedId={selectedSub?._id}
          onSelect={handleSubSelect}
          disabled={!selectedMaster}
          disabledHint="Select a Master Category to view sub categories"
          emptyLabel="No sub categories yet"
          emptySub={`Add sub categories under "${selectedMaster?.name}"`}
        />

        {/* 4 ── Customer Roles (filtered by sub category) ─────────── */}
        <CategoryPanel
          type="customer-role"
          title="Customer Roles"
          icon={<Shield className="h-4 w-4" />}
          accent="text-amber-500"
          placeholder="e.g. Decision Maker…"
          items={role.items}
          isLoading={role.isLoading}
          input={role.input}
          setInput={role.setInput}
          search={role.search}
          setSearch={v => { setRoleSearch(v); role.setSearch(v) }}
          isAdding={role.isAdding}
          onAdd={role.handleAdd}
          editState={role.editState}
          isSaving={role.isSaving}
          onEditStart={item => role.setEditState({ id: item._id, value: item.name })}
          onEditChange={v => role.setEditState(p => p ? { ...p, value: v } : null)}
          onEditSave={role.handleEditSave}
          onEditCancel={() => role.setEditState(null)}
          onDelete={openDelete("customer-role")}
          disabled={!selectedSub}
          disabledHint="Select a Sub Category to view customer roles"
          emptyLabel="No roles yet"
          emptySub={`Add roles under "${selectedSub?.name}"`}
        />
      </div>

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title={`Delete ${
          deleteModal.type === "customer-segment"         ? "Customer Segment"   :
          deleteModal.type === "customer-master-category" ? "Master Category"    :
          deleteModal.type === "customer-sub-category"    ? "Sub Category"       :
                                                           "Customer Role"
        }`}
        description="This action cannot be undone."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(EMPTY_DELETE)}
      />
    </>
  )
}