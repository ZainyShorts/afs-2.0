// ─── Shared primitive types ───────────────────────────────────────────────────

export interface Item {
  _id: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface EditState {
  id: string
  value: string
  methodId?: string
}

export interface DeleteBase {
  isOpen: boolean
  id: string
  name: string
}

export type SettingsSection =
  | "marketing"
  | "lead-status"
  | "product-type"
  | "users"
  | "customer-categories"
    "customer-purpose"