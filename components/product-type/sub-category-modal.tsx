"use client"

import { useEffect, useState } from "react"
import { X, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input }  from "@/components/ui/input"
import { AssetClass, MasterCategory } from "@/hooks/useProductType"

interface Props {
  isOpen:      boolean
  onClose:     () => void
  onSubmit:    (data: { name: string; masterCategoryId: string }) => Promise<void>
  isLoading:   boolean
  error:       string | null
  mode:        "add" | "edit"
  initialData: { name: string; masterCategoryId: string; assetClassId?: string } | null
  assetClasses:     AssetClass[]
  // Called when asset class changes so parent can load master categories
  onAssetClassChange: (assetClassId: string) => Promise<MasterCategory[]>
}

export function SubCategoryModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  error,
  mode,
  initialData,
  assetClasses,
  onAssetClassChange,
}: Props) {
  const [assetClassId,     setAssetClassId]     = useState("")
  const [masterCategories, setMasterCategories] = useState<MasterCategory[]>([])
  const [masterCategoryId, setMasterCategoryId] = useState("")
  const [name,             setName]             = useState("")
  const [loadingMC,        setLoadingMC]        = useState(false)
  const [errors,           setErrors]           = useState<{
    assetClassId?: string
    masterCategoryId?: string
    name?: string
  }>({})

  // When modal opens, pre-populate from initialData
  useEffect(() => {
    if (!isOpen) return
    setName(initialData?.name ?? "")
    setMasterCategoryId(initialData?.masterCategoryId ?? "")
    setErrors({})

    const initAC = initialData?.assetClassId ?? ""
    setAssetClassId(initAC)

    if (initAC) {
      setLoadingMC(true)
      onAssetClassChange(initAC)
        .then(setMasterCategories)
        .finally(() => setLoadingMC(false))
    } else {
      setMasterCategories([])
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData])

  if (!isOpen) return null

  const handleAssetClassChange = async (id: string) => {
    setAssetClassId(id)
    setMasterCategoryId("")
    setErrors((e) => ({ ...e, assetClassId: undefined, masterCategoryId: undefined }))
    if (!id) { setMasterCategories([]); return }
    setLoadingMC(true)
    const mcs = await onAssetClassChange(id)
    setMasterCategories(mcs)
    setLoadingMC(false)
  }

  const validate = () => {
    const e: typeof errors = {}
    if (!assetClassId)     e.assetClassId     = "Select a Property Asset Class first"
    if (!masterCategoryId) e.masterCategoryId = "Select a Master Category"
    if (!name.trim())      e.name             = "Name is required"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSubmit({ name: name.trim(), masterCategoryId })
  }

  const selectClass = `w-full h-9 rounded-md border px-3 text-sm bg-white
    focus:outline-none focus:ring-2 focus:ring-ring
    disabled:opacity-50 disabled:cursor-not-allowed`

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
              {mode === "edit" ? "Edit Sub Category" : "Add Sub Category"}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Asset Class → Master Category → Name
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

          {/* Step 1 — Asset Class */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Property Asset Class <span className="text-red-500">*</span>
            </label>
            <select
              value={assetClassId}
              onChange={(e) => handleAssetClassChange(e.target.value)}
              disabled={isLoading}
              className={`${selectClass} ${errors.assetClassId ? "border-red-400" : "border-input"}`}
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

          {/* Step 2 — Master Category (enabled only after asset class is chosen) */}
          <div className="space-y-1.5">
            <label className={`text-sm font-medium ${assetClassId ? "text-foreground" : "text-muted-foreground"}`}>
              Property Master Category <span className="text-red-500">*</span>
            </label>
            <select
              value={masterCategoryId}
              onChange={(e) => { setMasterCategoryId(e.target.value); setErrors((er) => ({ ...er, masterCategoryId: undefined })) }}
              disabled={isLoading || !assetClassId || loadingMC}
              className={`${selectClass} ${errors.masterCategoryId ? "border-red-400" : "border-input"}`}
            >
              <option value="">
                {loadingMC
                  ? "Loading…"
                  : !assetClassId
                  ? "Select asset class first"
                  : masterCategories.length === 0
                  ? "No master categories found"
                  : "Select master category…"}
              </option>
              {masterCategories.map((mc) => (
                <option key={mc._id} value={mc._id}>{mc.name}</option>
              ))}
            </select>
            {errors.masterCategoryId && (
              <p className="text-xs text-red-500">{errors.masterCategoryId}</p>
            )}
          </div>

          {/* Step 3 — Name */}
          <div className="space-y-1.5">
            <label className={`text-sm font-medium ${masterCategoryId ? "text-foreground" : "text-muted-foreground"}`}>
              Name <span className="text-red-500">*</span>
            </label>
            <Input
              value={name}
              onChange={(e) => { setName(e.target.value); setErrors((er) => ({ ...er, name: undefined })) }}
              placeholder="Enter sub category name…"
              className={errors.name ? "border-red-400 focus-visible:ring-red-300" : "bg-white"}
              disabled={isLoading || !masterCategoryId}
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