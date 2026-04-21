"use client"

import { useEffect, useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { Button }   from "@/components/ui/button"
import { Input }    from "@/components/ui/input"
import { UserFormData } from "@/lib/models/users"

const DEPARTMENTS = ["Sales", "Sales Coordination", "Database Management"] as const

interface Props {
  isOpen:      boolean
  onClose:     () => void
  onSubmit:    (data: UserFormData) => Promise<void>
  isLoading:   boolean
  error:       string | null
  mode:        "add" | "edit"
  initialData: UserFormData | null
}

const EMPTY: UserFormData = {
  firstName:  "",
  lastName:   "",
  email:      "",
  phone:      "",
  address:    "",
  department: "",
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

export function AddUserModal({ isOpen, onClose, onSubmit, isLoading, error, mode, initialData }: Props) {
  const [form, setForm]     = useState<UserFormData>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof UserFormData, string>>>({})

  useEffect(() => {
    setForm(initialData ?? EMPTY)
    setErrors({})
  }, [initialData, isOpen])

  if (!isOpen) return null

  const set = (field: keyof UserFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((er) => ({ ...er, [field]: undefined }))
  }

  const validate = (): boolean => {
    const errs: typeof errors = {}
    if (!form.firstName.trim())  errs.firstName  = "First name is required"
    if (!form.lastName.trim())   errs.lastName   = "Last name is required"
    if (!form.email.trim())      errs.email      = "Email is required"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = "Invalid email"
    if (!form.department)        errs.department = "Department is required"
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSubmit(form)
  }

  const inputClass = (field: keyof UserFormData) =>
    `bg-white ${errors[field] ? "border-red-400 focus-visible:ring-red-300" : ""}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !isLoading && onClose()} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {mode === "edit" ? "Edit User" : "Add New User"}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {mode === "edit" ? "Update user details" : "Fill in the details to create a new user"}
            </p>
          </div>
          <button
            onClick={() => !isLoading && onClose()}
            className="rounded-lg p-1.5 hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">

          {error && (
            <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Name row */}
          <div className="grid grid-cols-2 gap-4">
            <Field label="First Name" required>
              <Input
                value={form.firstName}
                onChange={set("firstName")}
                placeholder="John"
                className={inputClass("firstName")}
                disabled={isLoading}
              />
              {errors.firstName && <p className="text-xs text-red-500">{errors.firstName}</p>}
            </Field>
            <Field label="Last Name" required>
              <Input
                value={form.lastName}
                onChange={set("lastName")}
                placeholder="Doe"
                className={inputClass("lastName")}
                disabled={isLoading}
              />
              {errors.lastName && <p className="text-xs text-red-500">{errors.lastName}</p>}
            </Field>
          </div>

          <Field label="Email" required>
            <Input
              type="email"
              value={form.email}
              onChange={set("email")}
              placeholder="john.doe@company.com"
              className={inputClass("email")}
              disabled={isLoading}
            />
            {errors.email && <p className="text-xs text-red-500">{errors.email}</p>}
          </Field>

          <Field label="Phone">
            <Input
              type="tel"
              value={form.phone}
              onChange={set("phone")}
              placeholder="+971 50 000 0000"
              className={inputClass("phone")}
              disabled={isLoading}
            />
          </Field>

          <Field label="Department" required>
            <select
              value={form.department}
              onChange={set("department")}
              disabled={isLoading}
              className={`w-full h-9 rounded-md border px-3 text-sm bg-white
                focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0
                disabled:opacity-50 disabled:cursor-not-allowed
                ${errors.department ? "border-red-400" : "border-input"}`}
            >
              <option value="">Select department…</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            {errors.department && <p className="text-xs text-red-500">{errors.department}</p>}
          </Field>

          <Field label="Address">
            <textarea
              value={form.address}
              onChange={set("address")}
              placeholder="123 Main St, Dubai, UAE"
              rows={3}
              disabled={isLoading}
              className="w-full rounded-md border border-input px-3 py-2 text-sm bg-white
                placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring
                disabled:opacity-50 resize-none"
            />
          </Field>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30 rounded-b-2xl">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading} className="min-w-[100px]">
            {isLoading ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving…</>
            ) : (
              mode === "edit" ? "Save Changes" : "Create User"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}