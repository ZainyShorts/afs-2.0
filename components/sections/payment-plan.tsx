"use client"

import { useState, useEffect, useCallback } from "react"
import {
  CreditCard, ChevronDown, Plus, Trash2, Pencil,
  CalendarDays, Percent, X, Check, AlertCircle, Building2,
} from "lucide-react"
import { toast } from "sonner"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { apiFetch } from "@/lib/api"
import type { DeleteBase } from "@/lib/types"
import { Card, CardHeader, EmptyList, LoadingList } from "@/components/ui/ui-primitives"

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Project {
  _id: string
  projectName: string
  masterLocation: string
}

interface Installment {
  date: string
  constructionPct: number
  installmentPct: number
}

interface PaymentPlan {
  _id: string
  projectId: string
  projectName: string
  planName: string
  installments: Installment[]
  totalPct: number
  createdAt: string
}

interface InstallmentDraft {
  id: string   // local key for React
  date: string
  constructionPct: string
  installmentPct: string
}

const EMPTY_DELETE: DeleteBase = { isOpen: false, id: "", name: "" }

// ─── Helpers ───────────────────────────────────────────────────────────────────

function uid() {
  return Math.random().toString(36).slice(2)
}

function sumDraft(rows: InstallmentDraft[]): number {
  return rows.reduce((s, r) => s + (parseFloat(r.installmentPct) || 0), 0)
}

function draftToInstallment(r: InstallmentDraft): Installment {
  return {
    date: r.date.trim(),
    constructionPct: parseFloat(r.constructionPct) || 0,
    installmentPct: parseFloat(r.installmentPct) || 0,
  }
}

function blankRow(): InstallmentDraft {
  return { id: uid(), date: "", constructionPct: "", installmentPct: "" }
}

// ─── PctBar – visual indicator ─────────────────────────────────────────────────

function PctBar({ total }: { total: number }) {
  const clamped = Math.min(total, 100)
  const over = total > 100
  return (
    <div className="mt-1">
      <div className="flex justify-between text-xs mb-1">
        <span className={over ? "text-red-500 font-semibold" : "text-slate-500"}>
          {over ? `⚠ Exceeds 100% by ${(total - 100).toFixed(1)}%` : `${total.toFixed(1)}% allocated`}
        </span>
        <span className="text-slate-400">{(100 - total).toFixed(1)}% remaining</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${over ? "bg-red-400" : total === 100 ? "bg-emerald-400" : "bg-indigo-400"}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}

// ─── InstallmentEditor ─────────────────────────────────────────────────────────

interface InstallmentEditorProps {
  rows: InstallmentDraft[]
  onChange: (rows: InstallmentDraft[]) => void
}

function InstallmentEditor({ rows, onChange }: InstallmentEditorProps) {
  const total = sumDraft(rows)

  const update = (id: string, field: keyof InstallmentDraft, val: string) => {
    onChange(rows.map(r => r.id === id ? { ...r, [field]: val } : r))
  }

  const remove = (id: string) => {
    if (rows.length === 1) return
    onChange(rows.filter(r => r.id !== id))
  }

  const add = () => onChange([...rows, blankRow()])

  return (
    <div className="space-y-2">
      {/* Column headers */}
      <div className="grid grid-cols-[1fr_100px_100px_32px] gap-2 px-1">
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1">
          <CalendarDays className="h-3 w-3" /> Date / Milestone
        </span>
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide text-center flex items-center justify-center gap-1">
          <Percent className="h-3 w-3" /> Constr.
        </span>
        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide text-center flex items-center justify-center gap-1">
          <Percent className="h-3 w-3" /> Installmt.
        </span>
        <span />
      </div>

      {rows.map((row, idx) => (
        <div key={row.id} className="grid grid-cols-[1fr_100px_100px_32px] gap-2 items-center">
          <input
            type="text"
            placeholder={`e.g. On Booking, Month ${idx + 1}…`}
            value={row.date}
            onChange={e => update(row.id, "date", e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition"
          />
          <div className="relative">
            <input
              type="number"
              min={0}
              max={100}
              placeholder="0"
              value={row.constructionPct}
              onChange={e => update(row.id, "constructionPct", e.target.value)}
              className="w-full pr-6 pl-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition text-right"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">%</span>
          </div>
          <div className="relative">
            <input
              type="number"
              min={0}
              max={100}
              placeholder="0"
              value={row.installmentPct}
              onChange={e => update(row.id, "installmentPct", e.target.value)}
              className="w-full pr-6 pl-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition text-right"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">%</span>
          </div>
          <button
            onClick={() => remove(row.id)}
            disabled={rows.length === 1}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}

      <PctBar total={total} />

      <button
        onClick={add}
        className="mt-1 flex items-center gap-1.5 text-xs text-indigo-600 font-medium hover:text-indigo-800 transition"
      >
        <Plus className="h-3.5 w-3.5" /> Add row
      </button>
    </div>
  )
}

// ─── PlanCard ──────────────────────────────────────────────────────────────────

interface PlanCardProps {
  plan: PaymentPlan
  onEdit: () => void
  onDelete: () => void
}

function PlanCard({ plan, onEdit, onDelete }: PlanCardProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          onClick={() => setOpen(o => !o)}
          className="flex-1 flex items-center gap-3 text-left min-w-0"
        >
          <div className="h-8 w-8 rounded-lg bg-indigo-50 ring-1 ring-indigo-200 flex items-center justify-center shrink-0">
            <CreditCard className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-800 truncate">{plan.planName}</p>
            <p className="text-xs text-slate-400">{plan.installments.length} installments</p>
          </div>
          {/* Total badge */}
          <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
            plan.totalPct === 100
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              : plan.totalPct > 100
              ? "bg-red-50 text-red-600 ring-1 ring-red-200"
              : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
          }`}>
            {plan.totalPct}%
          </span>
          <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0 pl-2 border-l border-slate-100">
          <button
            onClick={onEdit}
            className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onDelete}
            className="h-7 w-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable table */}
      {open && (
        <div className="border-t border-slate-100 px-4 py-3 bg-slate-50">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400 uppercase tracking-wide">
                <th className="text-left font-semibold pb-2 pr-4">Date / Milestone</th>
                <th className="text-right font-semibold pb-2 pr-4">Construction %</th>
                <th className="text-right font-semibold pb-2">Installment %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {plan.installments.map((inst, i) => (
                <tr key={i}>
                  <td className="py-1.5 pr-4 text-slate-700 font-medium">{inst.date || "—"}</td>
                  <td className="py-1.5 pr-4 text-right text-slate-600">{inst.constructionPct}%</td>
                  <td className="py-1.5 text-right text-slate-800 font-semibold">{inst.installmentPct}%</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <td className="pt-2 text-slate-500 font-semibold">Total</td>
                <td />
                <td className={`pt-2 text-right font-bold ${plan.totalPct > 100 ? "text-red-500" : plan.totalPct === 100 ? "text-emerald-600" : "text-amber-600"}`}>
                  {plan.totalPct}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Modal ─────────────────────────────────────────────────────────────────────

interface PlanModalProps {
  projectId: string
  projectName: string
  plan?: PaymentPlan | null   // null = create
  onClose: () => void
  onSaved: (plan: PaymentPlan) => void
}

function PlanModal({ projectId, projectName, plan, onClose, onSaved }: PlanModalProps) {
  const isEdit = !!plan
  const [planName, setPlanName] = useState(plan?.planName ?? "")
  const [rows, setRows] = useState<InstallmentDraft[]>(
    plan
      ? plan.installments.map(i => ({
          id: uid(),
          date: i.date,
          constructionPct: String(i.constructionPct),
          installmentPct: String(i.installmentPct),
        }))
      : [blankRow()]
  )
  const [saving, setSaving] = useState(false)

  const total = sumDraft(rows)

  const handleSave = async () => {
    if (!planName.trim()) { toast.error("Plan name is required."); return }
    if (rows.some(r => !r.date.trim())) { toast.error("All rows need a date / milestone."); return }
    if (total > 100) { toast.error(`Total exceeds 100% (${total.toFixed(1)}%).`); return }
    if (total === 0) { toast.error("Total installment % cannot be 0."); return }

    setSaving(true)
    try {
      const payload = {
        projectId,
        projectName,
        planName: planName.trim(),
        installments: rows.map(draftToInstallment),
      }

      const result = isEdit
        ? await apiFetch<PaymentPlan>(`/api/payment-plans/${plan!._id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await apiFetch<PaymentPlan>("/api/payment-plans", {
            method: "POST",
            body: JSON.stringify(payload),
          })

      toast.success(isEdit ? "Plan updated." : "Plan created.")
      onSaved(result)
      onClose()
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-indigo-600 flex items-center justify-center">
              <CreditCard className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isEdit ? "Edit Payment Plan" : "New Payment Plan"}
              </h3>
              <p className="text-xs text-slate-400">{projectName}</p>
            </div>
          </div>
          <button onClick={onClose} className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Plan name */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Plan Name
            </label>
            <input
              type="text"
              placeholder="e.g. Standard 30/70, Post-Handover…"
              value={planName}
              onChange={e => setPlanName(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition"
            />
          </div>

          {/* Installments */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
              Installment Schedule
            </label>
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
              <InstallmentEditor rows={rows} onChange={setRows} />
            </div>
          </div>

          {total > 100 && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Total installment % exceeds 100%. Please adjust.
            </div>
          )}
        </div>

        {/* Modal footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || total > 100}
            className="flex items-center gap-2 px-5 py-2 text-sm rounded-xl bg-slate-900 text-white font-medium hover:bg-slate-700 disabled:opacity-50 transition"
          >
            {saving ? (
              "Saving…"
            ) : (
              <>
                <Check className="h-4 w-4" />
                {isEdit ? "Update Plan" : "Create Plan"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── PaymentPlansSection ───────────────────────────────────────────────────────

export function PaymentPlansSection() {
  const [projects,      setProjects]      = useState<Project[]>([])
  const [selectedProj,  setSelectedProj]  = useState<Project | null>(null)
  const [plans,         setPlans]         = useState<PaymentPlan[]>([])
  const [loadingProj,   setLoadingProj]   = useState(true)
  const [loadingPlans,  setLoadingPlans]  = useState(false)
  const [projOpen,      setProjOpen]      = useState(false)
  const [modalOpen,     setModalOpen]     = useState(false)
  const [editPlan,      setEditPlan]      = useState<PaymentPlan | null>(null)
  const [deleteModal,   setDeleteModal]   = useState<DeleteBase>(EMPTY_DELETE)
  const [isDeleting,    setIsDeleting]    = useState(false)

  // ── Load projects ──────────────────────────────────────────────────────────
 useEffect(() => {
  apiFetch<{ data: Project[] }>("/api/projects")
    .then(res => {
      console.log(res); // ✅ correct place
      setProjects(res ?? []);
    })
    .catch(e => toast.error(e.message))
    .finally(() => setLoadingProj(false));
}, []);
  // ── Load plans when project changes ───────────────────────────────────────
  const loadPlans = useCallback(async (projectId: string) => {
    setLoadingPlans(true)
    try {
      const data = await apiFetch<PaymentPlan[]>(`/api/payment-plans?projectId=${projectId}`)
      setPlans(Array.isArray(data) ? data : [])
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoadingPlans(false)
    }
  }, [])

  useEffect(() => {
    if (selectedProj) loadPlans(selectedProj._id)
    else setPlans([])
  }, [selectedProj, loadPlans])

  // ── Saved callback ─────────────────────────────────────────────────────────
  const onSaved = (plan: PaymentPlan) => {
    setPlans(prev => {
      const idx = prev.findIndex(p => p._id === plan._id)
      if (idx >= 0) {
        const copy = [...prev]
        copy[idx] = plan
        return copy
      }
      return [plan, ...prev]
    })
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await apiFetch(`/api/payment-plans/${deleteModal.id}`, { method: "DELETE" })
      setPlans(prev => prev.filter(p => p._id !== deleteModal.id))
      toast.success("Payment plan deleted.")
      setDeleteModal(EMPTY_DELETE)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsDeleting(false)
    }
  }

  // ──────────────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="max-w-2xl space-y-6">
        {/* ── Project selector ──────────────────────────────────────────── */}
        <div className="border border-slate-200 rounded-2xl bg-white shadow-sm">
  <CardHeader
    icon={<Building2 className="h-4 w-4" />}
    title="Select Project"
    count={projects.length}
    accent="text-indigo-500"
  />
  <div className="px-4 py-3 relative">   {/* ← relative HERE, not on inner div */}
    {loadingProj ? (
      <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
    ) : (
      <>
        <button
          onClick={() => setProjOpen(o => !o)}
          className="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm hover:border-indigo-300 transition"
        >
          {selectedProj ? (
            <div className="text-left">
              <p className="font-semibold text-slate-800">{selectedProj.projectName}</p>
              <p className="text-xs text-slate-400">{selectedProj.masterLocation}</p>
            </div>
          ) : (
            <span className="text-slate-400">Choose a project…</span>
          )}
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${projOpen ? "rotate-180" : ""}`} />
        </button>

        {projOpen && (
          <div className="absolute z-[999] top-[calc(100%+4px)] left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl">
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-50">
              {projects.map(p => (
                <button
                  key={p._id}
                  onClick={() => {
                    setSelectedProj(p)
                    setProjOpen(false)
                  }}
                  className={`w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 transition ${
                    selectedProj?._id === p._id ? "bg-indigo-50 text-indigo-700" : "text-slate-700"
                  }`}
                >
                  <p className="font-medium">{p.projectName}</p>
                  <p className="text-xs text-slate-400">{p.masterLocation}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    )}
  </div>
</div>

        {/* ── Plans list ────────────────────────────────────────────────── */}
        {selectedProj && (
          <Card>
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <CardHeader
                icon={<CreditCard className="h-4 w-4" />}
                title={`Payment Plans — ${selectedProj.projectName}`}
                count={plans.length}
                accent="text-indigo-500"
              />
              <button
                onClick={() => { setEditPlan(null); setModalOpen(true) }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-700 transition"
              >
                <Plus className="h-3.5 w-3.5" /> Add Plan
              </button>
            </div>

            <div className="p-4 space-y-3">
              {loadingPlans ? (
                <LoadingList />
              ) : plans.length === 0 ? (
                <EmptyList icon={CreditCard} label="No payment plans yet — add one above" />
              ) : (
                plans.map(plan => (
                  <PlanCard
                    key={plan._id}
                    plan={plan}
                    onEdit={() => { setEditPlan(plan); setModalOpen(true) }}
                    onDelete={() => setDeleteModal({ isOpen: true, id: plan._id, name: plan.planName })}
                  />
                ))
              )}
            </div>
          </Card>
        )}
      </div>

      {/* ── Create / Edit modal ───────────────────────────────────────────── */}
      {modalOpen && selectedProj && (
        <PlanModal
          projectId={selectedProj._id}
          projectName={selectedProj.projectName}
          plan={editPlan}
          onClose={() => { setModalOpen(false); setEditPlan(null) }}
          onSaved={onSaved}
        />
      )}

      {/* ── Delete confirmation ───────────────────────────────────────────── */}
      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Payment Plan"
        description="This will permanently remove the plan and all its installments."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal(EMPTY_DELETE)}
      />
    </>
  )
}