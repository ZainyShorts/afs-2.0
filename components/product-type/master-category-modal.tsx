"use client"

import { useEffect, useState, useCallback } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input }  from "@/components/ui/input"
import { AssetClass } from "@/hooks/useProductType"

interface Props {
  isOpen:      boolean
  onClose:     () => void
  onSubmit:    (data: { name: string; assetClassId: string }) => Promise<void>
  isLoading:   boolean
  error:       string | null
  mode:        "add" | "edit"
  initialData: { name: string; assetClassId: string } | null
  // Inject the asset classes list (already fetched by parent)
  assetClasses: AssetClass[]
}

export function MasterCategoryModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  error,
  mode,
  initialData,
  assetClasses,
}: Props) {
  const [name,         setName]         = useState("")
  const [assetClassId, setAssetClassId] = useState("")
  const [errors,       setErrors]       = useState<{ name?: string; assetClassId?: string }>({})

  useEffect(() => {
    setName(initialData?.name         ?? "")
    setAssetClassId(initialData?.assetClassId ?? "")
    setErrors({})
  }, [initialData, isOpen])

  if (!isOpen) return null

  const validate = () => {
    const e: typeof errors = {}
    if (!name.trim())   e.name         = "Name is required"
    if (!assetClassId)  e.assetClassId = "Please select a Property Asset Class"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSubmit({ name: name.trim(), assetClassId })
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
              {mode === "edit" ? "Edit Master Category" : "Add Master Category"}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Select an asset class, then enter a name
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

          {/* Asset Class Dropdown — select FIRST */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Property Asset Class <span className="text-red-500">*</span>
            </label>
            <select
              value={assetClassId}
              onChange={(e) => { setAssetClassId(e.target.value); setErrors((er) => ({ ...er, assetClassId: undefined })) }}
              disabled={isLoading}
              className={`w-full h-9 rounded-md border px-3 text-sm bg-white
                focus:outline-none focus:ring-2 focus:ring-ring
                disabled:opacity-50 disabled:cursor-not-allowed
                ${errors.assetClassId ? "border-red-400" : "border-input"}`}
            >
              <option value="">Select asset class…</option>
              {assetClasses.map((ac) => (
                <option key={ac._id} value={ac._id}>{ac.name}</option>
              ))}
            </select>
            {errors.assetClassId && (
              <p className="text-xs text-red-500">{errors.assetClassId}</p>
            )}
          </div>

          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Name <span className="text-red-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => { setName(e.target.value); setErrors((er) => ({ ...er, name: undefined })) }}
              placeholder="Enter master category name…"
              className={errors.name ? "border-red-400 focus-visible:ring-red-300" : "bg-white"}
              disabled={isLoading}
            />
            {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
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