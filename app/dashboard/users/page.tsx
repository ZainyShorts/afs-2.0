"use client"

import { useState, useEffect, useRef } from "react"
import { Sidebar }                  from "@/components/sidebar"
import { AddUserModal }             from "@/components/add-user-modal"
import { DeleteConfirmationModal }  from "@/components/delete-confirmation-modal"
import { Button }                  from "@/components/ui/button"
import { Input }                   from "@/components/ui/input"
import { Spinner }                 from "@/components/ui/spinner"
import { Plus, Search, AlertCircle, ChevronLeft, ChevronRight, Pencil, Trash2, Users } from "lucide-react"
import { useUsers }                from "@/hooks/useUsers"
import { UserFormData }            from "@/lib/models/users"

// ─── Debounce ─────────────────────────────────────────────────
function useDebounce<T>(value: T, delay: number): T {
  const [d, setD] = useState<T>(value)
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return d
}

// ─── Department badge ─────────────────────────────────────────
const DEPT_STYLES: Record<string, string> = {
  "Sales":               "bg-blue-50 text-blue-700 border-blue-200",
  "Sales Coordination":  "bg-violet-50 text-violet-700 border-violet-200",
  "Database Management": "bg-teal-50 text-teal-700 border-teal-200",
}

function DeptBadge({ value }: { value?: string }) {
  if (!value) return <span className="text-muted-foreground text-xs">—</span>
  const style = DEPT_STYLES[value] ?? "bg-gray-100 text-gray-700 border-gray-200"
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full border text-xs font-medium ${style}`}>
      {value}
    </span>
  )
}

function Cell({ value }: { value?: string | number }) {
  if (value === null || value === undefined || value === "")
    return <span className="text-muted-foreground text-xs">—</span>
  return <span className="text-sm text-foreground">{value}</span>
}

// ─── Modal state ──────────────────────────────────────────────
type ModalState =
  | { mode: "closed" }
  | { mode: "add" }
  | { mode: "edit"; userId: string; initialData: UserFormData }

const DEPARTMENTS = ["", "Sales", "Sales Coordination", "Database Management"] as const

export default function UsersPage() {
  const [currentPage,  setCurrentPage]  = useState("users")
  const [searchQuery,  setSearchQuery]  = useState("")
  const [deptFilter,   setDeptFilter]   = useState("")
  const [page,         setPage]         = useState(1)
  const [limit]                         = useState(50)
  const [modalState,   setModalState]   = useState<ModalState>({ mode: "closed" })
  const [deleteModal,  setDeleteModal]  = useState({ isOpen: false, userId: "", userName: "" })
  const [isDeleting,   setIsDeleting]   = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError,  setSubmitError]  = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchQuery, 400)

  const { users, pagination, loading, error, fetchUsers, createUser, updateUser, deleteUserRecord } = useUsers()

  const fetchRef = useRef(fetchUsers)
  useEffect(() => { fetchRef.current = fetchUsers }, [fetchUsers])

  useEffect(() => {
    const filters: Record<string, string> = {}
    if (debouncedSearch && debouncedSearch.length >= 3) filters.search = debouncedSearch
    if (deptFilter) filters.department = deptFilter
    fetchRef.current(filters, page, limit)
  }, [debouncedSearch, deptFilter, page, limit])

  // ── Modal helpers ─────────────────────────────────────────
  const openAdd = () => { setSubmitError(null); setModalState({ mode: "add" }) }

  const openEdit = (u: any) => {
    setSubmitError(null)
    setModalState({
      mode: "edit",
      userId: u._id,
      initialData: {
        firstName:  u.firstName  ?? "",
        lastName:   u.lastName   ?? "",
        email:      u.email      ?? "",
        phone:      u.phone      ?? "",
        address:    u.address    ?? "",
        department: u.department ?? "",
      },
    })
  }

  const closeModal = () => { if (!isSubmitting) { setModalState({ mode: "closed" }); setSubmitError(null) } }

  const handleSubmit = async (data: UserFormData) => {
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      if (modalState.mode === "edit") await updateUser(modalState.userId, data)
      else                            await createUser(data)
      setModalState({ mode: "closed" })
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save user"
      setSubmitError(msg)
      throw err
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteClick   = (id: string, name: string) =>
    setDeleteModal({ isOpen: true, userId: id, userName: name })

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteUserRecord(deleteModal.userId)
      setDeleteModal({ isOpen: false, userId: "", userName: "" })
    } catch (e) { console.error(e) }
    finally     { setIsDeleting(false) }
  }

  const isModalOpen = modalState.mode !== "closed"

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8">

          {/* Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Users</h1>
                <p className="text-muted-foreground mt-1">Manage team members and their departments</p>
              </div>
              <Button onClick={openAdd} disabled={loading} className="flex items-center gap-2 shadow-sm">
                <Plus className="h-4 w-4" /> Add User
              </Button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900">Error loading users</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Search + Filter + Count */}
          <div className="mb-6 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users… (min 3 chars)"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1) }}
                  className="pl-10 bg-white"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => { setDeptFilter(e.target.value); setPage(1) }}
                className="h-9 rounded-md border border-input px-3 text-sm bg-white
                  focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">All Departments</option>
                {DEPARTMENTS.filter(Boolean).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {loading ? (
                <><Spinner className="h-4 w-4" /><span>Loading…</span></>
              ) : (
                <><span className="font-medium text-foreground">{pagination.total}</span>{" "}
                  {pagination.total === 1 ? "user" : "users"} found</>
              )}
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    {["Name", "Email", "Phone", "Department", "Address", "Actions"].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center">
                        <div className="flex justify-center items-center gap-2">
                          <Spinner className="h-4 w-4" />
                          <span className="text-muted-foreground">Loading users…</span>
                        </div>
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <div className="flex flex-col items-center justify-center py-16 px-4">
                          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                            <Users className="h-6 w-6 text-muted-foreground" />
                          </div>
                          <p className="text-muted-foreground text-center">
                            No users found. Click &quot;Add User&quot; to create one.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u._id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            {/* Avatar */}
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <span className="text-xs font-semibold text-primary">
                                {(u.firstName?.[0] ?? "").toUpperCase()}
                                {(u.lastName?.[0]  ?? "").toUpperCase()}
                              </span>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {u.firstName} {u.lastName}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={u.email} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><Cell value={u.phone} /></td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><DeptBadge value={u.department} /></td>
                        <td className="px-4 py-3.5 max-w-[200px]">
                          <span className="text-sm text-foreground line-clamp-1">{u.address || <span className="text-muted-foreground text-xs">—</span>}</span>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost" size="sm"
                              onClick={() => openEdit(u)}
                              className="text-blue-600 hover:bg-blue-50 hover:text-blue-700 gap-1"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </Button>
                            <Button
                              variant="ghost" size="sm"
                              onClick={() => handleDeleteClick(u._id, `${u.firstName} ${u.lastName}`)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700 gap-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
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
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      <AddUserModal
        key={modalState.mode === "edit" ? `edit-${modalState.userId}` : "add"}
        isOpen={isModalOpen}
        onClose={closeModal}
        onSubmit={handleSubmit}
        isLoading={isSubmitting}
        error={submitError}
        mode={modalState.mode === "edit" ? "edit" : "add"}
        initialData={modalState.mode === "edit" ? modalState.initialData : null}
      />

      <DeleteConfirmationModal
        isOpen={deleteModal.isOpen}
        title="Delete User?"
        description={`Are you sure you want to delete "${deleteModal.userName}"? This action cannot be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, userId: "", userName: "" })}
      />
    </div>
  )
}