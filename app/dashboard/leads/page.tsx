"use client"

import { useState, useEffect, useCallback } from "react"
import {
  Plus, Search, X, Loader2,
  ChevronLeft, ChevronRight, Pencil, Trash2, CalendarDays, User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sidebar } from "@/components/sidebar"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { useDebounce } from "@/hooks/useDebounce"
import { toast } from "sonner"
import {
  LeadModal,
  type OptionItem, type MarketingSource, type UserItem,
  type LeadStatus, type LocationItem, type ProjectItem,
  type PropertyAssetClass, type PropertyMasterCategory, type PropertySubCategory,
} from "@/components/LeadModal"

// ─── Types ────────────────────────────────────────────────────────
interface LeadRow {
  _id: string
  leadDate: string; leadDueDate?: string
  marketingMethod?: OptionItem; marketingSource?: OptionItem
  assignedToUser?: { _id: string; firstName: string; lastName: string }
  leadStatus?: OptionItem
  customerName?: string; customerTel?: string; customerMob?: string; customerEmail?: string
  paymentMethod?: string; budgetFrom?: number; budgetTo?: number
  // DB stores these as plain name strings
  propertyAssetClass?: string
  propertyMasterCategory?: string
  propertySubCategory?: string
  masterLocation?: string; project?: string; noOfBedroom?: string
  createdAt: string; updatedAt: string
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res  = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options })
  const json = await res.json()
  if (!res.ok) throw new Error(json.message ?? "Something went wrong.")
  return (json.data ?? json) as T
}

// ─── Status Badge ─────────────────────────────────────────────────
const STATUS_COLORS: Record<string, string> = {
  "New Lead":             "bg-blue-100 text-blue-700",
  "Contacted":            "bg-yellow-100 text-yellow-700",
  "Qualified":            "bg-emerald-100 text-emerald-700",
  "Site Visit Scheduled": "bg-purple-100 text-purple-700",
  "Site Visit Done":      "bg-indigo-100 text-indigo-700",
  "Negotiation":          "bg-orange-100 text-orange-700",
  "Closed Won":           "bg-green-100 text-green-700",
  "Closed Lost":          "bg-red-100 text-red-700",
  "Pending":              "bg-slate-100 text-slate-600",
}
function StatusBadge({ name }: { name?: string }) {
  const color = (name && STATUS_COLORS[name]) ?? "bg-slate-100 text-slate-500"
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${color}`}>
      {name ?? "—"}
    </span>
  )
}

// ─── Page ─────────────────────────────────────────────────────────
export default function LeadsPage() {
  const [leads,   setLeads]   = useState<LeadRow[]>([])
  const [total,   setTotal]   = useState(0)
  const [pages,   setPages]   = useState(1)
  const [loading, setLoading] = useState(true)
  const [page,    setPage]    = useState(1)
  const limit = 50

  const [methods,   setMethods]   = useState<OptionItem[]>([])
  const [sources,   setSources]   = useState<MarketingSource[]>([])
  const [users,     setUsers]     = useState<UserItem[]>([])
  const [statuses,  setStatuses]  = useState<LeadStatus[]>([])
  const [locations, setLocations] = useState<LocationItem[]>([])
  const [projects,  setProjects]  = useState<ProjectItem[]>([])
  const [propertyAssetClasses,     setPropertyAssetClasses]     = useState<PropertyAssetClass[]>([])
  const [propertyMasterCategories, setPropertyMasterCategories] = useState<PropertyMasterCategory[]>([])
  const [propertySubCategories,    setPropertySubCategories]    = useState<PropertySubCategory[]>([])

  const [search,        setSearch]        = useState("")
  const debouncedSearch = useDebounce(search, 350)

  const [modalOpen,   setModalOpen]   = useState(false)
  const [editId,      setEditId]      = useState<string | null>(null)
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; id: string; name: string }>({
    isOpen: false, id: "", name: "",
  })
  const [isDeleting, setIsDeleting] = useState(false)

  // ── Reference data ─────────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      fetch("/api/marketing-methods").then((r) => r.json()),
      fetch("/api/marketing-sources").then((r) => r.json()),
      fetch("/api/users?limit=100").then((r) => r.json()),
      fetch("/api/lead-statuses").then((r) => r.json()),
      fetch("/api/locations?limit=100").then((r) => r.json()),
      fetch("/api/projects?limit=100").then((r) => r.json()),
      fetch("/api/property-asset-class").then((r) => r.json()),
      fetch("/api/property-master-category").then((r) => r.json()),
      fetch("/api/property-sub-category").then((r) => r.json()),
    ]).then(([mm, ms, uu, ls, loc, proj, pac, pmc, psc]) => {
      setMethods(Array.isArray(mm)   ? mm   : mm.data   ?? [])
      setSources(Array.isArray(ms)   ? ms   : ms.data   ?? [])
      setUsers(Array.isArray(uu)     ? uu   : uu.data   ?? [])
      setStatuses(Array.isArray(ls)  ? ls   : ls.data   ?? [])
      setLocations(Array.isArray(loc) ? loc : loc.locations ?? loc.data ?? [])
      setProjects(Array.isArray(proj) ? proj : proj.data ?? [])
      setPropertyAssetClasses(Array.isArray(pac)     ? pac : pac.data ?? [])
      setPropertyMasterCategories(Array.isArray(pmc) ? pmc : pmc.data ?? [])
      setPropertySubCategories(Array.isArray(psc)    ? psc : psc.data ?? [])
    }).catch(() => toast.error("Failed to load reference data."))
  }, [])

  // ── Fetch leads ────────────────────────────────────────────────
  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set("page",  String(page))
      params.set("limit", String(limit))
      if (debouncedSearch) params.set("search", debouncedSearch)
      const res  = await fetch(`/api/leads?${params.toString()}`)
      const json = await res.json()
      setLeads(json.data  ?? [])
      setTotal(json.total ?? 0)
      setPages(json.pages ?? 1)
    } catch {
      toast.error("Failed to fetch leads.")
    } finally {
      setLoading(false)
    }
  }, [page, debouncedSearch])

  useEffect(() => { fetchLeads() }, [fetchLeads])
  useEffect(() => { setPage(1)  }, [debouncedSearch])

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await apiFetch(`/api/leads/${deleteModal.id}`, { method: "DELETE" })
      toast.success("Lead deleted.")
      setDeleteModal({ isOpen: false, id: "", name: "" })
      fetchLeads()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
    } finally {
      setIsDeleting(false)
    }
  }

  const fmtDate = (d?: string) =>
    d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }) : "—"
  const fmtAED = (n?: number) =>
    n != null ? `AED ${Number(n).toLocaleString()}` : "—"

  // Column headers — Property group now has 5 cols (asset class, master, sub, location, project+beds)
  const COL_HEADERS = [
    "Date", "Status", "Method / Source", "Assigned To",       // Lead Details  (0-3)
    "Name", "Mobile", "Email",                                 // Customer      (4-6)
    "Payment", "Range (AED)",                                  // Budget        (7-8)
    "Asset Class", "Master Cat.", "Sub Cat.", "Location",      // Property      (9-12)
    "Project", "Beds",                                         // Requirement   (13-14)
  ]
  const RIGHT_BORDERED = new Set([3, 6, 8, 12, 14])

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-6 lg:p-6">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Leads</h1>
              <p className="text-slate-400 mt-0.5 text-sm">{total} lead{total !== 1 ? "s" : ""}</p>
            </div>
            <Button
              onClick={() => { setEditId(null); setModalOpen(true) }}
              className="flex items-center gap-2 self-start sm:self-auto bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" /> Add Lead
            </Button>
          </div>

          {/* Search */}
          <div className="relative mb-4 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              placeholder="Search name, email, mobile…"
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white text-sm border-slate-200"
            />
            {search && (
              <button onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th colSpan={4} className="px-3 py-2 text-center text-xs font-bold bg-blue-50   text-blue-600   border-r border-slate-100">Lead Details</th>
                    <th colSpan={3} className="px-3 py-2 text-center text-xs font-bold bg-emerald-50 text-emerald-600 border-r border-slate-100">Customer</th>
                    <th colSpan={2} className="px-3 py-2 text-center text-xs font-bold bg-orange-50  text-orange-600  border-r border-slate-100">Budget</th>
                    <th colSpan={4} className="px-3 py-2 text-center text-xs font-bold bg-violet-50  text-violet-600  border-r border-slate-100">Property</th>
                    <th colSpan={2} className="px-3 py-2 text-center text-xs font-bold bg-rose-50    text-rose-600    border-r border-slate-100">Requirement</th>
                    <th className="px-3 py-2 bg-slate-50" />
                  </tr>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {COL_HEADERS.map((h, i) => (
                      <th key={h} className={`px-3 py-2.5 text-left text-xs font-semibold text-slate-400 whitespace-nowrap ${
                        RIGHT_BORDERED.has(i) ? "border-r border-slate-100" : ""
                      }`}>{h}</th>
                    ))}
                    <th className="px-3 py-2.5 bg-slate-50" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr><td colSpan={16} className="py-16 text-center">
                      <Loader2 className="h-6 w-6 animate-spin text-slate-200 mx-auto" />
                    </td></tr>
                  ) : leads.length === 0 ? (
                    <tr><td colSpan={16} className="py-16 text-center text-slate-400 text-sm">
                      {search ? "No leads match your search." : 'No leads yet. Click "Add Lead" to get started.'}
                    </td></tr>
                  ) : leads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-blue-50/20 transition-colors group">

                      {/* Lead Details */}
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-slate-700">{fmtDate(lead.leadDate)}</span>
                          {lead.leadDueDate && (
                            <span className="text-slate-400 flex items-center gap-1">
                              <CalendarDays className="h-2.5 w-2.5" />{fmtDate(lead.leadDueDate)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <StatusBadge name={lead.leadStatus?.name} />
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-slate-700">{lead.marketingMethod?.name ?? "—"}</span>
                          <span className="text-slate-400">{lead.marketingSource?.name ?? "—"}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap border-r border-slate-100">
                        <span className="flex items-center gap-1 text-slate-600">
                          <User className="h-3 w-3 text-slate-300" />
                          {lead.assignedToUser
                            ? `${lead.assignedToUser.firstName ?? ""} ${lead.assignedToUser.lastName ?? ""}`.trim() || "—"
                            : "—"}
                        </span>
                      </td>

                      {/* Customer */}
                      <td className="px-3 py-2.5 text-xs font-semibold text-slate-700 whitespace-nowrap">{lead.customerName ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-400">{lead.customerMob ?? lead.customerTel ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-400 border-r border-slate-100">{lead.customerEmail ?? "—"}</td>

                      {/* Budget */}
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-600">{lead.paymentMethod ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap border-r border-slate-100 text-slate-600">
                        {lead.budgetFrom || lead.budgetTo
                          ? `${fmtAED(lead.budgetFrom)} – ${fmtAED(lead.budgetTo)}` : "—"}
                      </td>

                      {/* Property — all plain string fields from DB */}
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-600">{lead.propertyAssetClass     ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-600">{lead.propertyMasterCategory ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-600">{lead.propertySubCategory    ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap border-r border-slate-100 text-slate-600">{lead.masterLocation ?? "—"}</td>

                      {/* Requirement */}
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap text-slate-600">{lead.project     ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap border-r border-slate-100 text-slate-600">{lead.noOfBedroom ?? "—"}</td>

                      {/* Actions */}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditId(lead._id); setModalOpen(true) }}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => setDeleteModal({ isOpen: true, id: lead._id, name: lead.customerName ?? "this lead" })}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50">
                <p className="text-xs text-slate-400">
                  Showing {((page - 1) * limit) + 1}–{Math.min(page * limit, total)} of {total}
                </p>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                    className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 transition-all">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: Math.min(5, pages) }, (_, i) => {
                    const n = page <= 3 ? i + 1 : page - 2 + i
                    if (n < 1 || n > pages) return null
                    return (
                      <button key={n} onClick={() => setPage(n)}
                        className={`h-7 w-7 rounded-lg text-xs font-semibold transition-all ${
                          n === page ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:bg-white hover:border hover:border-slate-200"
                        }`}>{n}</button>
                    )
                  })}
                  <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages}
                    className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 transition-all">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <LeadModal
        open={modalOpen} editId={editId}
        onClose={() => { setModalOpen(false); setEditId(null) }}
        onSaved={fetchLeads}
        methods={methods} sources={sources} users={users} statuses={statuses}
        locations={locations} projects={projects}
        propertyAssetClasses={propertyAssetClasses}
        propertyMasterCategories={propertyMasterCategories}
        propertySubCategories={propertySubCategories}
      />

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Lead"
        description="Are you sure you want to delete this lead? This action cannot be undone."
        itemName={deleteModal.name}
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal({ isOpen: false, id: "", name: "" })}
      />
    </div>
  )
}