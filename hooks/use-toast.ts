'use client'

import { toast as sonnerToast } from 'sonner'

type ToastOptions = {
  title?: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
  duration?: number
}

function toast({ title, description, action, duration }: ToastOptions) {
  const id = sonnerToast(title ?? '', {
    description,
    duration,
    action: action
      ? {
          label: action.label,
          onClick: action.onClick,
        }
      : undefined,
  })

  return {
    id,
    dismiss: () => sonnerToast.dismiss(id),
    update: (props: ToastOptions) =>
      sonnerToast(props.title ?? '', {
        id,
        description: props.description,
        action: props.action
          ? {
              label: props.action.label,
              onClick: props.action.onClick,
            }
          : undefined,
      }),
  }
}

function useToast() {
  return {
    toast,
    dismiss: (toastId?: string | number) => sonnerToast.dismiss(toastId),
  }
}

export { useToast, toast }