// ─── enums.ts ─────────────────────────────────────────────────
// Single source of truth for all dropdown / select options

export const CUSTOMER_SEGMENT = [
  "Supplier",
  "Customer",
] as const
export type CustomerSegment = (typeof CUSTOMER_SEGMENT)[number]

export const CUSTOMER_MASTER_CATEGORY = [
  "Architect & Engineering Consultants",
  "Contractor",
  "Building Materials",
  "Service Provider",
  "Seller",
  "Residential Buyers",
  "Residential Tenants",
  "Commercial Buyers",
] as const
export type CustomerMasterCategory = (typeof CUSTOMER_MASTER_CATEGORY)[number]

export const CUSTOMER_SUB_CATEGORY = [
  "Land & Pre-Development",
  "Design & Engineering",
  "Construction",
  "Building Materials",
  "MEP",
  "Finishing",
  "Infrastructure",
  "Property Management",
] as const
export type CustomerSubCategory = (typeof CUSTOMER_SUB_CATEGORY)[number]

export const MARKET = [
  "Primary Sales",
  "Hybrid",
  "Unknown",
  "Secondary",
] as const
export type Market = (typeof MARKET)[number]

export const PRODUCT_FOCUS = [
  "Apartments",
  "Townhouses",
  "Villas",
  "Mansions",
  "Office",
  "Retail",
  "Mixed-Use",
  "Logistics",
] as const
export type ProductFocus = (typeof PRODUCT_FOCUS)[number] 

// src/lib/project-enums.ts
// ─── Single source of truth for all project dropdown options ───

export const PLOT_PERMISSIONS = [
  "Apartments",
  "Townhouses",
  "Villas",
  "Mansions",
  "Office",
  "Retail",
  "Mixed-Use",
  "Logistics",
  "Industrial",
  "Hotels",
  "Resorts",
  "Short-Term Stay",
  "Residential Land",
  "Commercial Land",
  "Industrial Land",
  "Master Development",
  "Healthcare",
  "Education",
  "Data & Tech",
  "Energy & Utilities",
] as const
export type PlotPermission = (typeof PLOT_PERMISSIONS)[number]

export const PROJECT_LEGAL_STATUS = [
  "Cancelled",
  "Pending",
  "Active",
  "Re Design",
  "On Hold",
] as const
export type ProjectLegalStatus = (typeof PROJECT_LEGAL_STATUS)[number]

export const PROJECT_COMPLETION_STATUS = [
  "Not Started",
  "Under Construction",
  "On Hold",
  "Completed",
  "Handed Over",
] as const
export type ProjectCompletionStatus = (typeof PROJECT_COMPLETION_STATUS)[number]

export const SALES_STATUS = [
  "Primary Sales",
  "OffPlan Resale",
  "Primary + OffPlan Resale",
  "Pending",
] as const
export type SalesStatus = (typeof SALES_STATUS)[number]