"use client"

import { useEffect, useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input }  from "@/components/ui/input"

interface Props {
  isOpen:      boolean
  onClose:     () => void
  onSubmit:    (name: string) => Promise<void>
  isLoading:   boolean
  error:       string | null
  mode:        "add" | "edit"
  initialName: string
  title:       string       // e.g. "Property Asset Class"
}

export function NameModal({ isOpen, onClose, onSubmit, isLoading, error, mode, initialName, title }: Props) {
  const [name,     setName]     = useState("")
  const [nameErr,  setNameErr]  = useState("")

  useEffect(() => {
    setName(initialName)
    setNameErr("")
  }, [initialName, isOpen])

  if (!isOpen) return null

  const handleSubmit = async () => {
    if (!name.trim()) { setNameErr("Name is required"); return }
    setNameErr("")
    await onSubmit(name.trim())
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit()
    if (e.key === "Escape" && !isLoading) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => !isLoading && onClose()}
      />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {mode === "edit" ? `Edit ${title}` : `Add ${title}`}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {mode === "edit" ? "Update the name below" : "Enter a name to create a new entry"}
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
        <div className="px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Name <span className="text-red-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => { setName(e.target.value); setNameErr("") }}
              onKeyDown={handleKeyDown}
              placeholder={`Enter ${title.toLowerCase()} name…`}
              className={nameErr ? "border-red-400 focus-visible:ring-red-300" : "bg-white"}
              disabled={isLoading}
              autoFocus
            />
            {nameErr && <p className="text-xs text-red-500">{nameErr}</p>}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30 rounded-b-2xl">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading} className="min-w-[110px]">
            {isLoading
              ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving…</>
              : mode === "edit" ? "Save Changes" : "Create"
            }
          </Button>
        </div>
      </div>
    </div>
  )
}