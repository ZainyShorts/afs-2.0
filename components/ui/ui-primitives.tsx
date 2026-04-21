"use client"

import {
  Search, X, Plus, Loader2, Check, Pencil, Trash2,
  ChevronLeft, ChevronRight, AlertCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input  } from "@/components/ui/input"
import type { EditState } from "@/lib/types"

// ─── Card ─────────────────────────────────────────────────────────────────────

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm ${className}`}>
      {children}
    </div>
  )
}

// ─── CardHeader ───────────────────────────────────────────────────────────────

export function CardHeader({
  icon,
  title,
  count,
  accent,
}: {
  icon: React.ReactNode
  title: string
  count?: number
  accent?: string
}) {
  return (
    <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
      <div className="flex items-center gap-3">
        <div className={`h-8 w-8 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center ${accent ?? ""}`}>
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800 leading-none">{title}</p>
          {count !== undefined && (
            <p className="text-xs text-slate-400 mt-0.5">
              {count} {count === 1 ? "entry" : "entries"}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── AddBar ───────────────────────────────────────────────────────────────────

export function AddBar({
  value,
  onChange,
  onAdd,
  isAdding,
  placeholder,
  disabled = false,
  children,
}: {
  value: string
  onChange: (v: string) => void
  onAdd: () => void
  isAdding: boolean
  placeholder: string
  disabled?: boolean
  children?: React.ReactNode
}) {
  return (
    <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50 space-y-2.5">
      {children}
      <div className="flex gap-2">
        <Input
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => e.key === "Enter" && onAdd()}
          disabled={isAdding || disabled}
          className="bg-white text-sm h-9 border-slate-200 focus-visible:ring-1 focus-visible:ring-slate-400"
        />
        <Button
          onClick={onAdd}
          size="sm"
          disabled={isAdding || !value.trim() || disabled}
          className="h-9 px-4 gap-1.5 bg-slate-800 hover:bg-slate-700 text-white shadow-sm shrink-0 rounded-xl"
        >
          {isAdding
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <Plus    className="h-3.5 w-3.5" />
          }
          Add
        </Button>
      </div>
    </div>
  )
}

// ─── SearchBar ────────────────────────────────────────────────────────────────

export function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  return (
    <div className="px-5 py-2.5 border-b border-slate-100">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
        <Input
          placeholder={placeholder}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="pl-9 pr-8 h-8 text-sm bg-slate-50 border-slate-200 focus-visible:ring-1 focus-visible:ring-slate-300"
        />
        {value && (
          <button
            onClick={() => onChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

// ─── ListItem ─────────────────────────────────────────────────────────────────

export function ListItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between px-5 py-3 hover:bg-slate-50/70 transition-colors group">
      {children}
    </li>
  )
}

// ─── InlineEdit ───────────────────────────────────────────────────────────────

export function InlineEdit({
  state,
  isSaving,
  onChange,
  onSave,
  onCancel,
}: {
  state: EditState
  isSaving: boolean
  onChange: (v: string) => void
  onSave: () => void
  onCancel: () => void
}) {
  return (
    <div className="flex items-center gap-2 flex-1">
      <Input
        value={state.value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter")  onSave()
          if (e.key === "Escape") onCancel()
        }}
        autoFocus
        disabled={isSaving}
        className="h-8 text-sm border-slate-300 focus-visible:ring-1 focus-visible:ring-slate-400"
      />
      <button
        onClick={onSave}
        disabled={isSaving || !state.value.trim()}
        className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 disabled:opacity-40 shrink-0"
      >
        {isSaving
          ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
          : <Check   className="h-3.5 w-3.5" />
        }
      </button>
      <button
        onClick={onCancel}
        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 shrink-0"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

// ─── RowActions ───────────────────────────────────────────────────────────────

export function RowActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
      <button
        onClick={onEdit}
        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
      >
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={onDelete}
        className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

// ─── EmptyList / LoadingList ──────────────────────────────────────────────────

export function EmptyList({
  icon: Icon,
  label,
  sub,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  sub?: string
}) {
  return (
    <li className="flex flex-col items-center justify-center py-14 px-4 text-center">
      <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
        <Icon className="h-5 w-5 text-slate-300" />
      </div>
      <p className="text-sm font-medium text-slate-400">{label}</p>
      {sub && <p className="text-xs text-slate-300 mt-1">{sub}</p>}
    </li>
  )
}

export function LoadingList() {
  return (
    <li className="flex items-center justify-center py-14">
      <Loader2 className="h-5 w-5 animate-spin text-slate-300" />
    </li>
  )
}

// ─── Chip ─────────────────────────────────────────────────────────────────────

type ChipVariant = "blue" | "violet" | "teal" | "slate" | "amber" | "rose"

const CHIP_STYLES: Record<ChipVariant, string> = {
  blue:   "bg-sky-50    text-sky-700    ring-sky-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
  teal:   "bg-teal-50   text-teal-700   ring-teal-200",
  slate:  "bg-slate-100 text-slate-600  ring-slate-200",
  amber:  "bg-amber-50  text-amber-700  ring-amber-200",
  rose:   "bg-rose-50   text-rose-700   ring-rose-200",
}

export function Chip({ label, variant }: { label: string; variant: ChipVariant }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded-md ring-1 text-xs font-medium ${CHIP_STYLES[variant]}`}>
      {label}
    </span>
  )
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export function Pagination({
  page,
  pages,
  total,
  onPrev,
  onNext,
}: {
  page: number
  pages: number
  total: number
  onPrev: () => void
  onNext: () => void
}) {
  if (pages <= 1) return null
  return (
    <div className="mt-4 flex items-center justify-between px-1">
      <p className="text-xs text-slate-400">
        Page {page} of {pages} · {total} total
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline" size="sm"
          onClick={onPrev} disabled={page === 1}
          className="h-8 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl"
        >
          <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Prev
        </Button>
        <Button
          variant="outline" size="sm"
          onClick={onNext} disabled={page === pages}
          className="h-8 border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl"
        >
          Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </div>
  )
}

// ─── ErrorBanner ─────────────────────────────────────────────────────────────

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 p-3.5 bg-red-50 border border-red-200 rounded-xl mb-5">
      <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
      <p className="text-sm text-red-700">{message}</p>
    </div>
  )
}

// ─── Table primitives ─────────────────────────────────────────────────────────

export function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-400 uppercase tracking-widest whitespace-nowrap">
      {children}
    </th>
  )
}

export function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-3">{children}</td>
}

export function LoadingTr({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="py-16 text-center">
        <div className="flex justify-center items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-slate-300" />
          <span className="text-sm text-slate-400">Loading…</span>
        </div>
      </td>
    </tr>
  )
}

export function EmptyTr({
  cols,
  icon: Icon,
  label,
}: {
  cols: number
  icon: React.ComponentType<{ className?: string }>
  label: string
}) {
  return (
    <tr>
      <td colSpan={cols}>
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
            <Icon className="h-5 w-5 text-slate-300" />
          </div>
          <p className="text-sm text-slate-400">{label}</p>
        </div>
      </td>
    </tr>
  )
}