// src/app/page.tsx
"use client"

import { useState, useEffect, useRef } from "react"
import { Sidebar } from "@/components/sidebar"
import { AddCustomerModal } from "@/components/add-customer-modal"
import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Plus, Search, Users, AlertCircle, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { useContacts, ContactFormData } from "@/hooks/useContacts"

// ─── Debounce ──────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ─── Badge ─────────────────────────────────────────────────────
function Badge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-primary/10 text-primary whitespace-nowrap">
      {label}
    </span>
  )
}

// ─── Segment pill ──────────────────────────────────────────────
// customerSegment is now stored as { _id, name } — read .name for display
function SegmentPill({ value }: { value: { _id: string; name: string } | string | null | undefined }) {
  // Gracefully handle both the new object shape and any legacy string values
  const label = typeof value === "object" && value !== null ? value.name : (value ?? "")
  if (!label) return <span className="text-muted-foreground text-xs">—</span>

  const isSupplier = label === "Supplier"
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
        isSupplier ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
      }`}
    >
      {label}
    </span>
  )
}

// ─── Truncate cell ─────────────────────────────────────────────
function Cell({ value, className = "" }: { value?: string; className?: string }) {
  if (!value) return <span className="text-muted-foreground text-xs">—</span>
  return (
    <span className={`text-sm text-foreground ${className}`} title={value}>
      {value}
    </span>
  )
}

// ─── Modal state shape ─────────────────────────────────────────
type ModalState =
  | { mode: "closed" }
  | { mode: "add" }
  | { mode: "edit"; contactId: string; initialData: ContactFormData }

export default function Home() {
  const [currentPage, setCurrentPage] = useState("contact-list")
  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage] = useState(1)
  const [limit] = useState(50)

  // Single unified modal state — prevents add/edit from ever conflicting
  const [modalState, setModalState] = useState<ModalState>({ mode: "closed" })

  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean
    contactId: string
    contactName: string
  }>({ isOpen: false, contactId: "", contactName: "" })

  const [isDeleting, setIsDeleting] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchQuery, 400)

  const { contacts, pagination, loading, error, fetchContacts, createContact, updateContact, deleteContactRecord } =
    useContacts()

  const fetchRef = useRef(fetchContacts)
  useEffect(() => { fetchRef.current = fetchContacts }, [fetchContacts])

  useEffect(() => {
    const filters: Record<string, string> = {}
    if (debouncedSearch) filters.search = debouncedSearch
    fetchRef.current(filters, page, limit)
  }, [debouncedSearch, page, limit])

  // ── Modal open helpers ───────────────────────────────────────
  const openAddModal = () => {
    setSubmitError(null)
    setModalState({ mode: "add" })
  }

  const openEditModal = (contact: any) => {
    setSubmitError(null)
    // customerSegment is now a { _id, name } object — pass it through as-is
    const initialData: ContactFormData = {
      customerSegment: contact.customerSegment,
      customerMasterCategory: contact.customerMasterCategory,
      customerSubCategory: contact.customerSubCategory,
      companyName: contact.companyName ?? "",
      contactName: contact.contactName ?? "",
      designation: contact.designation ?? "",
      decisionLevel: contact.decisionLevel ?? "",
      market: contact.market ?? "",
      productFocus: contact.productFocus ?? [],
      notes: contact.notes ?? "",
      email: contact.email ?? "",
      mobile: contact.mobile ?? "",
      tel: contact.tel ?? "",
      whatsApp: contact.whatsApp ?? "",
      website: contact.website ?? "",
      officeAddress: contact.officeAddress ?? "",
    }
    setModalState({ mode: "edit", contactId: contact._id, initialData })
  }

  const closeModal = () => {
    if (!isSubmitting) {
      setModalState({ mode: "closed" })
      setSubmitError(null)
    }
  }

  // ── Submit handlers ──────────────────────────────────────────
  const handleSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      if (modalState.mode === "edit") {
        await updateContact(modalState.contactId, data)
      } else {
        await createContact(data)
      }
      setModalState({ mode: "closed" })
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save contact"
      setSubmitError(msg)
      throw err // re-throw so modal can also display inline error
    } finally {
      setIsSubmitting(false)
    }
  }

  // ── Delete handlers ──────────────────────────────────────────
  const handleDeleteClick = (id: string, name: string) => {
    setDeleteModal({ isOpen: true, contactId: id, contactName: name })
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteContactRecord(deleteModal.contactId)
      setDeleteModal({ isOpen: false, contactId: "", contactName: "" })
    } catch (err) {
      console.error(err)
    } finally {
      setIsDeleting(false)
    }
  }

  // ─── Column groups ──────────────────────────────────────────
  const colGroups = [
    { label: "Customer Type", cols: 3 },
    { label: "Customer Profile", cols: 4 },
    { label: "Product Profile", cols: 3 },
    { label: "Customer Contact Details", cols: 6 },
    { label: "", cols: 1 }, // Actions
  ]

  const isModalOpen = modalState.mode !== "closed"

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8">

          {/* Page Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Contact List</h1>
                <p className="text-muted-foreground mt-1">Manage customers and suppliers</p>
              </div>
              <Button
                onClick={openAddModal}
                disabled={loading}
                className="flex items-center gap-2 shadow-sm"
              >
                <Plus className="h-4 w-4" />
                Add Contact
              </Button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900">Error loading contacts</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Search & Stats */}
          <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search contacts... (min 3 chars)"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                className="pl-10 bg-white"
              />
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {loading ? (
                <><Spinner className="h-4 w-4" /><span>Loading...</span></>
              ) : (
                <><span className="font-medium text-foreground">{pagination.total}</span>{" "}
                  {pagination.total === 1 ? "contact" : "contacts"} found</>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1600px]">
                <thead>
                  {/* Group row */}
                  <tr className="border-b border-border">
                    {colGroups.map((g, i) =>
                      g.label ? (
                        <th
                          key={i}
                          colSpan={g.cols}
                          className="px-4 py-2 text-center text-xs font-bold text-foreground uppercase tracking-wider bg-primary/5 border-r border-border last:border-r-0"
                        >
                          {g.label}
                        </th>
                      ) : (
                        <th key={i} colSpan={g.cols} className="bg-muted/30" />
                      )
                    )}
                  </tr>
                  {/* Column row */}
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Customer Segment</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Master Category</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap border-r border-border">Sub Category</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Company Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Contact Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Designation</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap border-r border-border">Decision Level</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Market</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Product Focus</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap border-r border-border">Notes</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">E-Mail</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Mobile</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Tel</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">WhatsApp</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Web Site</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Office Address</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={17} className="px-4 py-8 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <Spinner className="h-4 w-4" />
                          <span className="text-muted-foreground">Loading contacts...</span>
                        </div>
                      </td>
                    </tr>
                  ) : contacts.length === 0 ? (
                    <tr>
                      <td colSpan={17}>
                        <div className="flex flex-col items-center justify-center py-16 px-4">
                          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                            <Users className="h-6 w-6 text-muted-foreground" />
                          </div>
                          <p className="text-muted-foreground text-center">
                            No contacts found. Click &quot;Add Contact&quot; to create one.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    contacts.map((c) => (
                      <tr key={c._id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {/* customerSegment is now { _id, name } — SegmentPill handles both shapes */}
                          <SegmentPill value={c.customerSegment} />
                        </td>
                        <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap max-w-[160px] truncate">
                          {c.customerMasterCategory?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap border-r border-border/50">
                          {c.customerSubCategory?.name ?? "—"}
                        </td>
                        <td className="px-4 py-3.5 text-sm font-medium text-foreground whitespace-nowrap">{c.companyName}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={c.contactName} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={c.designation} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap border-r border-border/50"><Cell value={c.decisionLevel} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {c.market
                            ? <Badge label={c.market} />
                            : <span className="text-muted-foreground text-xs">—</span>}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {c.productFocus?.length > 0
                              ? c.productFocus.map((pf: string) => <Badge key={pf} label={pf} />)
                              : <span className="text-muted-foreground text-xs">—</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted-foreground max-w-[140px] truncate border-r border-border/50" title={c.notes}>
                          {c.notes || <span className="text-xs">—</span>}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {c.email
                            ? <a href={`mailto:${c.email}`} className="text-sm text-primary hover:underline">{c.email}</a>
                            : <span className="text-muted-foreground text-xs">—</span>}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={c.mobile} className="font-mono text-xs" /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={c.tel} className="font-mono text-xs" /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={c.whatsApp} className="font-mono text-xs" /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {c.website
                            ? <a href={c.website} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline truncate max-w-[120px] block">{c.website}</a>
                            : <span className="text-muted-foreground text-xs">—</span>}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted-foreground max-w-[160px] truncate" title={c.officeAddress}>
                          {c.officeAddress || <span className="text-xs">—</span>}
                        </td>

                        {/* ── Actions ─────────────────────────────── */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditModal(c)}
                              className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 gap-1"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteClick(c._id, c.companyName)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700 gap-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {!loading && pagination.pages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage(Math.min(pagination.pages, page + 1))} disabled={page === pagination.pages}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Unified Add / Edit Modal ──────────────────────────── */}
      <AddCustomerModal
        key={
          modalState.mode === "edit"
            ? `edit-${modalState.contactId}`
            : "add"
        }
        isOpen={isModalOpen}
        onClose={closeModal}
        onSubmit={handleSubmit}
        isLoading={isSubmitting}
        error={submitError}
        mode={modalState.mode === "edit" ? "edit" : "add"}
        initialData={modalState.mode === "edit" ? modalState.initialData : null}
      />

      {/* ── Delete Modal ──────────────────────────────────────── */}
      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete Contact"
        description="Are you sure you want to delete this contact? This action cannot be undone."
        itemName={deleteModal.contactName}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, contactId: "", contactName: "" })}
      />
    </div>
  )
}