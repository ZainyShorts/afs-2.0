"use client"

import { useState, useEffect, useCallback } from "react"
import { 
  FolderOpen, Tag, Plus, Pencil, Trash2, X, Check,
  ChevronDown, Layout, PlusCircle, Filter
} from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { apiFetch } from "@/lib/api"
import type { DeleteBase } from "@/lib/types"

export function AdditionalRoomsSection() {
  // --- Master State ---
  const [masters, setMasters] = useState<any[]>([])
  const [selectedMaster, setSelectedMaster] = useState<string>("")
  const [masterInput, setMasterInput] = useState("")
  const [isAddingMaster, setIsAddingMaster] = useState(false)
  const [deleteMaster, setDeleteMaster] = useState<DeleteBase>({ isOpen: false, id: "", name: "" })

  // --- Sub State ---
  const [subs, setSubs] = useState<any[]>([])
  const [subsLoading, setSubsLoading] = useState(false)
  const [subInput, setSubInput] = useState("")
  const [isAddingSub, setIsAddingSub] = useState(false)
  const [editSub, setEditSub] = useState<{ id: string; value: string } | null>(null)
  const [isSavingSub, setIsSavingSub] = useState(false)
  const [deleteSub, setDeleteSub] = useState<DeleteBase>({ isOpen: false, id: "", name: "" })

  // ─── Fetching Logic ────────────────────────────────────────────────────────

  const fetchMasters = useCallback(async () => {
    try {
      const data = await apiFetch<any[]>("/api/additional-rooms/masters")
      setMasters(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load master categories.")
    }
  }, [])

  const fetchSubs = useCallback(async (masterId: string) => {
    if (!masterId) {
      setSubs([])
      return
    }
    setSubsLoading(true)
    try {
      const data = await apiFetch<any[]>(`/api/additional-rooms/subs?master=${masterId}`)
      setSubs(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message || "Failed to load sub categories.")
    } finally {
      setSubsLoading(false)
    }
  }, [])

  useEffect(() => { fetchMasters() }, [fetchMasters])
  useEffect(() => { fetchSubs(selectedMaster) }, [selectedMaster, fetchSubs])

  // ─── Master Handlers ───────────────────────────────────────────────────────

  const handleAddMaster = async () => {
    const name = masterInput.trim()
    if (!name) return

    setIsAddingMaster(true)
    try {
      const item = await apiFetch<any>("/api/additional-rooms/masters", {
        method: "POST",
        body: JSON.stringify({ name }),
      })
      setMasters(prev => [...prev, item])
      setSelectedMaster(item._id)
      setMasterInput("")
      toast.success("Master category created.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAddingMaster(false)
    }
  }

  const handleDeleteMaster = async () => {
    try {
      await apiFetch(`/api/additional-rooms/masters/${deleteMaster.id}`, { method: "DELETE" })
      setMasters(prev => prev.filter(m => m._id !== deleteMaster.id))
      if (selectedMaster === deleteMaster.id) setSelectedMaster("")
      setDeleteMaster({ isOpen: false, id: "", name: "" })
      toast.success("Master category and its subs deleted.")
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  // ─── Sub Handlers ──────────────────────────────────────────────────────────

  const handleAddSub = async () => {
    const name = subInput.trim()
    if (!name || !selectedMaster) return

    setIsAddingSub(true)
    try {
      const item = await apiFetch<any>("/api/additional-rooms/subs", {
        method: "POST",
        body: JSON.stringify({ name, masterCategory: selectedMaster }),
      })
      setSubs(prev => [...prev, item])
      setSubInput("")
      toast.success("Sub category added.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsAddingSub(false)
    }
  }

  const handleSaveSub = async () => {
    if (!editSub?.value.trim()) return
    setIsSavingSub(true)
    try {
      const updated = await apiFetch<any>(`/api/additional-rooms/subs/${editSub.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editSub.value.trim() }),
      })
      setSubs(prev => prev.map(s => s._id === editSub.id ? updated : s))
      setEditSub(null)
      toast.success("Sub category updated.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsSavingSub(false)
    }
  }

  const handleDeleteSub = async () => {
    try {
      await apiFetch(`/api/additional-rooms/subs/${deleteSub.id}`, { method: "DELETE" })
      setSubs(prev => prev.filter(s => s._id !== deleteSub.id))
      setDeleteSub({ isOpen: false, id: "", name: "" })
      toast.success("Sub category removed.")
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-8">
      
      {/* SECTION 1: Master Category Selection */}
      <section className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-sm p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-emerald-500" />
              Primary Category
            </h3>
            <p className="text-xs text-zinc-500">Select or create a parent category for your rooms.</p>
          </div>
          
          {selectedMaster && (
            <button 
              onClick={() => setDeleteMaster({ 
                isOpen: true, 
                id: selectedMaster, 
                name: masters.find(m => m._id === selectedMaster)?.name || "" 
              })}
              className="text-xs font-medium text-red-500 hover:text-red-600 flex items-center gap-1 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Category
            </button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-4">
          {/* Dropdown Select */}
          <div className="relative flex-[1.5]">
            <select
              value={selectedMaster}
              onChange={(e) => setSelectedMaster(e.target.value)}
              className="w-full h-12 pl-4 pr-10 appearance-none bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none transition-all cursor-pointer"
            >
              <option value="">Choose a category...</option>
              {masters.map(m => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
          </div>

          <div className="flex items-center justify-center text-zinc-300 dark:text-zinc-700 font-medium">OR</div>

          {/* Quick Add Master */}
          <div className="flex-1 flex gap-2">
            <input 
              value={masterInput}
              onChange={(e) => setMasterInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddMaster()}
              placeholder="Add new category..."
              className="flex-1 h-12 px-4 bg-white dark:bg-zinc-950 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl text-sm focus:border-emerald-500 focus:ring-0 outline-none transition-all"
            />
            <button 
              onClick={handleAddMaster}
              disabled={isAddingMaster || !masterInput.trim()}
              className="h-12 w-12 flex items-center justify-center bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 text-white rounded-xl hover:opacity-90 disabled:opacity-50 transition-all active:scale-95"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 2: Sub Category Management */}
      <section className={`transition-all duration-500 ${!selectedMaster ? "opacity-40 grayscale pointer-events-none scale-[0.99]" : "opacity-100"}`}>
        <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-lg overflow-hidden">
          
          {/* Input Header */}
          <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50">
            <div className="flex items-center gap-2 mb-4">
              <div className="h-8 w-8 rounded-lg bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center">
                <Tag className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              </div>
              <h3 className="text-base font-semibold">Sub-Categories</h3>
            </div>
            
            <div className="flex gap-3">
              <input 
                value={subInput}
                onChange={(e) => setSubInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddSub()}
                placeholder="Enter sub-category name (e.g. Master Suite, Guest Bath)"
                className="flex-1 h-12 px-4 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
              />
              <button 
                onClick={handleAddSub}
                disabled={isAddingSub || !subInput.trim()}
                className="h-12 px-6 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl transition-all shadow-md shadow-violet-500/10 active:scale-95 disabled:opacity-50"
              >
                Add Room
              </button>
            </div>
          </div>

          {/* List Area */}
          <div className="min-h-[300px] max-h-[500px] overflow-y-auto">
            {subsLoading ? (
              <div className="flex items-center justify-center py-20 animate-pulse text-zinc-400 text-sm">Loading rooms...</div>
            ) : subs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-zinc-400 italic">
                <Layout className="h-12 w-12 mb-4 opacity-10" />
                <p className="text-sm">No sub-categories found for this selection.</p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                <AnimatePresence initial={false}>
                  {subs.map((s) => (
                    <motion.div 
                      key={s._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="group flex items-center justify-between p-4 px-6 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all"
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className="h-2 w-2 rounded-full bg-violet-500/40 group-hover:bg-violet-500 transition-colors" />
                        
                        {editSub?.id === s._id ? (
                          <input 
                            autoFocus
                            value={editSub.value}
                            onChange={(e) => setEditSub({...editSub, value: e.target.value})}
                            onKeyDown={(e) => e.key === "Enter" && handleSaveSub()}
                            className="flex-1 bg-transparent border-b-2 border-violet-500 outline-none text-sm py-1 font-medium"
                          />
                        ) : (
                          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{s.name}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                        {editSub?.id === s._id ? (
                          <>
                            <button onClick={handleSaveSub} className="p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors">
                              <Check className="h-4 w-4" />
                            </button>
                            <button onClick={() => setEditSub(null)} className="p-2 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              onClick={() => setEditSub({ id: s._id, value: s.name })} 
                              className="p-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => setDeleteSub({ isOpen: true, id: s._id, name: s.name })}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ─── Modals ──────────────────────────────────────────────────────────── */}
      
      <DeleteConfirmationModal
        isOpen={deleteMaster.isOpen}
        title="Delete Category?"
        description="Warning: This will also remove all associated sub-categories. This action cannot be undone."
        itemName={deleteMaster.name}
        onConfirm={handleDeleteMaster}
        onCancel={() => setDeleteMaster({ isOpen: false, id: "", name: "" })}
      />

      <DeleteConfirmationModal
        isOpen={deleteSub.isOpen}
        title="Remove Room Detail"
        description="Are you sure you want to delete this specific sub-category?"
        itemName={deleteSub.name}
        onConfirm={handleDeleteSub}
        onCancel={() => setDeleteSub({ isOpen: false, id: "", name: "" })}
      />

    </div>
  )
}