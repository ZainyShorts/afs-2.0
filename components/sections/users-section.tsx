"use client"

import { useState, useEffect, useRef } from "react"
import { Users, Search, Plus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input  } from "@/components/ui/input"

import { DeleteConfirmationModal } from "@/components/delete-confirmation-modal"
import { AddUserModal }            from "@/components/add-user-modal"
import { useUsers }                from "@/hooks/useUsers"
import type { UserFormData }       from "@/lib/models/users"

import { useLocalDebounce } from "@/lib/useLocalDebounce"
import {
  Card, ErrorBanner, Pagination,
  Th, Td, LoadingTr, EmptyTr,
} from "@/components/ui/ui-primitives"

// ─── Constants ────────────────────────────────────────────────────────────────

const DEPARTMENTS = ["Sales", "Sales Coordination", "Database Management"] as const
type Department = (typeof DEPARTMENTS)[number]

const DEPT_STYLES: Record<Department, string> = {
  "Sales":                "bg-sky-50    text-sky-700    ring-sky-200",
  "Sales Coordination":   "bg-violet-50 text-violet-700 ring-violet-200",
  "Database Management":  "bg-teal-50   text-teal-700   ring-teal-200",
}

const deptStyle = (dept: string) =>
  DEPT_STYLES[dept as Department] ?? "bg-slate-100 text-slate-600 ring-slate-200"

// ─── Modal state type ─────────────────────────────────────────────────────────

type ModalState =
  | { mode: "closed" }
  | { mode: "add" }
  | { mode: "edit"; userId: string; initialData: UserFormData }

// ─── User avatar initials ─────────────────────────────────────────────────────

function UserAvatar({ first, last }: { first?: string; last?: string }) {
  const initials =
    `${(first?.[0] ?? "").toUpperCase()}${(last?.[0] ?? "").toUpperCase()}`
  return (
    <div className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
      <span className="text-xs font-bold text-slate-600">{initials}</span>
    </div>
  )
}

// ─── UsersSection ─────────────────────────────────────────────────────────────

export function UsersSection() {
  const [searchQuery, setSearchQuery] = useState("")
  const [deptFilter,  setDeptFilter]  = useState("")
  const [page,        setPage]        = useState(1)
  const [modalState,  setModalState]  = useState<ModalState>({ mode: "closed" })
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, userId: "", userName: "" })
  const [isDeleting,  setIsDeleting]  = useState(false)
  const [isSubmitting,setIsSubmitting]= useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const dSearch = useLocalDebounce(searchQuery, 400)

  const { users, pagination, loading, error, fetchUsers, createUser, updateUser, deleteUserRecord } = useUsers()
  const fetchRef = useRef(fetchUsers)
  useEffect(() => { fetchRef.current = fetchUsers }, [fetchUsers])

  useEffect(() => {
    const filters: Record<string, string> = {}
    if (dSearch && dSearch.length >= 3) filters.search = dSearch
    if (deptFilter)                     filters.department = deptFilter
    fetchRef.current(filters, page, 50)
  }, [dSearch, deptFilter, page])

  // ── Modal helpers ─────────────────────────────────────────────────────────

  const openAdd = () => {
    setSubmitError(null)
    setModalState({ mode: "add" })
  }

  const openEdit = (u: typeof users[number]) => {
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

  const closeModal = () => {
    if (!isSubmitting) {
      setModalState({ mode: "closed" })
      setSubmitError(null)
    }
  }

  // ── CRUD ──────────────────────────────────────────────────────────────────

  const handleSubmit = async (data: UserFormData) => {
    setIsSubmitting(true); setSubmitError(null)
    try {
      if (modalState.mode === "edit") await updateUser(modalState.userId, data)
      else                            await createUser(data)
      setModalState({ mode: "closed" })
    } catch (e: any) {
      setSubmitError(e.message)
      throw e
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      await deleteUserRecord(deleteModal.userId)
      setDeleteModal({ isOpen: false, userId: "", userName: "" })
    } catch (e) {
      console.error(e)
    } finally {
      setIsDeleting(false)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="flex flex-col sm:flex-row gap-2 flex-1">
          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search users… (min 3 chars)"
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setPage(1) }}
              className="pl-10 bg-white border-slate-200 rounded-xl"
            />
          </div>
          {/* Department filter */}
          <select
            value={deptFilter}
            onChange={e => { setDeptFilter(e.target.value); setPage(1) }}
            className="h-9 rounded-xl border border-slate-200 px-3 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-slate-400"
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">
            {!loading && `${pagination.total} ${pagination.total === 1 ? "user" : "users"}`}
          </span>
          <Button onClick={openAdd} className="gap-2 bg-slate-800 hover:bg-slate-700 text-white shadow-sm rounded-xl">
            <Plus className="h-4 w-4" />Add User
          </Button>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {/* Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                {["Name", "Email", "Phone", "Department", "Address", "Actions"].map(h => (
                  <Th key={h}>{h}</Th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <LoadingTr cols={6} />
              ) : users.length === 0 ? (
                <EmptyTr cols={6} icon={Users} label="No users found." />
              ) : (
                users.map(u => (
                  <tr key={u._id} className="hover:bg-slate-50/60 transition-colors">
                    {/* Name */}
                    <Td>
                      <div className="flex items-center gap-3">
                        <UserAvatar first={u.firstName} last={u.lastName} />
                        <span className="text-sm font-medium text-slate-700 whitespace-nowrap">
                          {u.firstName} {u.lastName}
                        </span>
                      </div>
                    </Td>
                    <Td><span className="text-sm text-slate-500 whitespace-nowrap">{u.email || "—"}</span></Td>
                    <Td><span className="text-sm text-slate-500 whitespace-nowrap">{u.phone || "—"}</span></Td>
                    {/* Department badge */}
                    <Td>
                      {u.department ? (
                        <span className={`inline-block px-2 py-0.5 rounded-md ring-1 text-xs font-medium ${deptStyle(u.department)}`}>
                          {u.department}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </Td>
                    <Td>
                      <span className="text-sm text-slate-500 line-clamp-1 max-w-[180px]">
                        {u.address || "—"}
                      </span>
                    </Td>
                    {/* Actions */}
                    <Td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost" size="sm"
                          onClick={() => openEdit(u)}
                          className="text-slate-600 hover:bg-slate-100 gap-1 h-7 text-xs rounded-lg"
                        >
                          <Pencil className="h-3 w-3" />Edit
                        </Button>
                        <Button
                          variant="ghost" size="sm"
                          onClick={() => setDeleteModal({ isOpen: true, userId: u._id, userName: `${u.firstName} ${u.lastName}` })}
                          className="text-red-500 hover:bg-red-50 gap-1 h-7 text-xs rounded-lg"
                        >
                          <Trash2 className="h-3 w-3" />Delete
                        </Button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {!loading && pagination.pages > 1 && (
        <Pagination
          page={page} pages={pagination.pages} total={pagination.total}
          onPrev={() => setPage(p => Math.max(1, p - 1))}
          onNext={() => setPage(p => Math.min(pagination.pages, p + 1))}
        />
      )}

      {/* Modals */}
      <AddUserModal
        key={modalState.mode === "edit" ? `edit-${modalState.userId}` : "add"}
        isOpen={modalState.mode !== "closed"}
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
        description={`Delete "${deleteModal.userName}"? This cannot be undone.`}
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteModal({ isOpen: false, userId: "", userName: "" })}
      />
    </>
  )
}