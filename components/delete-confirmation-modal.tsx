"use client"

import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"

interface DeleteConfirmationModalProps {
  isOpen: boolean
  title: string
  description: string
  itemName?: string
  isLoading?: boolean
  onConfirm: () => Promise<void>
  onCancel: () => void
  isDangerous?: boolean
}

export function DeleteConfirmationModal({
  isOpen,
  title,
  description,
  itemName,
  isLoading = false,
  onConfirm,
  onCancel,
  isDangerous = true,
}: DeleteConfirmationModalProps) {
  if (!isOpen) return null

  const handleConfirm = async () => {
    try {
      await onConfirm()
    } catch (error) {
      console.error("Delete failed:", error)
    }
  }

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-999 bg-black/50 transition-opacity"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-9999 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-xl shadow-lg border border-border overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header with Warning Icon */}
          <div className="px-6 py-4 border-b border-border bg-red-50">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-red-100 flex items-center justify-center">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-red-900">{title}</h2>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-4">
            <p className="text-sm text-foreground mb-2">
              {description}
            </p>
            {itemName && (
              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Item to delete:</p>
                <p className="text-sm font-medium text-foreground truncate">
                  {itemName}
                </p>
              </div>
            )}
            <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-200">
              <p className="text-xs font-medium text-red-900">
                ⚠️ This action cannot be undone.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isLoading}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isLoading ? (
                <>
                  <Spinner className="h-4 w-4 mr-2" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}