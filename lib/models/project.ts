// src/lib/models/project.ts
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"

const COLLECTION = "projects"

// ─── Document shape ────────────────────────────────────────────
export interface ProjectDocument {
  _id: string
  masterLocationId: string
  masterLocation: string
  projectName: string
  basement: number | string
  ground: number | string
  podium: number | string
  floors: number | string
  plotPermission1: string
  plotPermission2: string
  plotPermission3: string
  plotPermission4: string
  plotPermission5: string
  plotNumber: string
  far: number | string
  plotSizeSqFt: number | string
  plotBuaSqFt: number | string
  launchDate: string
  completionDate: string
  projectLegalStatus: string
  projectCompletionStatus: string
  salesStatus: string
  downPayment: number | string
  duringConstruction: number | string
  uponCompletion: number | string
  postHandover: number | string

  facilities: string[]
  facilityNames: string[]
  subFacilities: string[]
  subFacilityNames: string[]

  amenities: string[]
  amenityNames: string[]
  subAmenities: string[]
  subAmenityNames: string[]

  costPlotAed: number | string
  costConstructionAed: number | string
  costSellingAed: number | string
  costOtherAed: number | string
  costTotalAed: number | string
  costTotalPerSqFt: number | string

  developerName: string
  status: "active" | "inactive" | "deleted"
  createdAt: Date
  updatedAt: Date
}

export type ProjectFormData = Omit<ProjectDocument, "_id" | "status" | "createdAt" | "updatedAt">

export interface QueryFilters {
  search?: string
  masterLocationId?: string
  masterLocation?: string
  developerName?: string
  salesStatus?: string
  projectLegalStatus?: string
  projectCompletionStatus?: string
  status?: "active" | "inactive"
  [key: string]: string | undefined
}

// ─── Ensure indexes ────────────────────────────────────────────
export async function ensureIndexes() {
  const db = await getDatabase()
  const col = db.collection(COLLECTION)

  await Promise.all([
    col.createIndex({ projectName: 1 }),
    col.createIndex({ masterLocation: 1 }),
    col.createIndex({ masterLocationId: 1 }),
    col.createIndex({ developerName: 1 }),
    col.createIndex({ status: 1 }),

    col.createIndex(
      { masterLocation: 1, salesStatus: 1, status: 1 },
      { name: "idx_location_sales_status" }
    ),

    col.createIndex(
      { masterLocationId: 1, status: 1 },
      { name: "idx_locationId_status" }
    ),

    col.createIndex(
      {
        projectName: "text",
        masterLocation: "text",
        developerName: "text",
        plotNumber: "text",
      },
      { name: "idx_text_search" }
    ),

    col.createIndex({ createdAt: -1 }, { name: "idx_createdAt" }),
  ])
}

// ─── Serialize ─────────────────────────────────────────────────
function serialize(doc: any): ProjectDocument {
  return {
    ...doc,
    _id: doc._id.toString(),

    // ✅ FIX: always return string to frontend
    masterLocationId: doc.masterLocationId
      ? doc.masterLocationId.toString()
      : "",

    facilities: Array.isArray(doc.facilities) ? doc.facilities : [],
    facilityNames: Array.isArray(doc.facilityNames) ? doc.facilityNames : [],
    subFacilities: Array.isArray(doc.subFacilities) ? doc.subFacilities : [],
    subFacilityNames: Array.isArray(doc.subFacilityNames) ? doc.subFacilityNames : [],
    amenities: Array.isArray(doc.amenities) ? doc.amenities : [],
    amenityNames: Array.isArray(doc.amenityNames) ? doc.amenityNames : [],
    subAmenities: Array.isArray(doc.subAmenities) ? doc.subAmenities : [],
    subAmenityNames: Array.isArray(doc.subAmenityNames) ? doc.subAmenityNames : [],
  }
}

// ─── Build query ───────────────────────────────────────────────
function buildQuery(filters: QueryFilters): Record<string, any> {
  const query: Record<string, any> = {
    status: { $ne: "deleted" },
  }

  if (filters.search && filters.search.length >= 3) {
    query.$text = { $search: filters.search }
  }

  // ✅ 🔥 CRITICAL FIX: convert to ObjectId
  if (filters.masterLocationId && ObjectId.isValid(filters.masterLocationId)) {
    query.masterLocationId = new ObjectId(filters.masterLocationId)
  }

  if (filters.masterLocation) {
    query.masterLocation = new RegExp(filters.masterLocation, "i")
  }

  if (filters.developerName) {
    query.developerName = new RegExp(filters.developerName, "i")
  }

  if (filters.salesStatus) {
    query.salesStatus = filters.salesStatus
  }

  if (filters.projectLegalStatus) {
    query.projectLegalStatus = filters.projectLegalStatus
  }

  if (filters.projectCompletionStatus) {
    query.projectCompletionStatus = filters.projectCompletionStatus
  }

  if (filters.status) {
    query.status = filters.status
  }

  return query
}

// ─── CRUD ──────────────────────────────────────────────────────
export async function getProjects(
  filters: QueryFilters = {},
  sort: { field: string; order: 1 | -1 } = { field: "createdAt", order: -1 },
  page = 1,
  limit = 50
) {
  const db = await getDatabase()
  const col = db.collection(COLLECTION)

  const query = buildQuery(filters)

  console.log("🔥 FINAL QUERY:", query) // ← DEBUG

  const total = await col.countDocuments(query)

  const docs = await col
    .find(query)
    .sort({ [sort.field]: sort.order })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray()

  return {
    success: true,
    data: docs.map(serialize),
    pagination: { total, page, pages: Math.ceil(total / limit), limit },
  }
}

// ─── Single ────────────────────────────────────────────────────
export async function getProjectById(id: string) {
  if (!ObjectId.isValid(id)) return null

  const db = await getDatabase()
  const doc = await db.collection(COLLECTION).findOne({ _id: new ObjectId(id) })

  return doc ? serialize(doc) : null
}

// ─── Create ────────────────────────────────────────────────────
export async function createProject(data: ProjectFormData) {
  const db = await getDatabase()
  const now = new Date()

  const result = await db.collection(COLLECTION).insertOne({
    ...data,
    status: "active",
    createdAt: now,
    updatedAt: now,
  })

  const doc = await db.collection(COLLECTION).findOne({ _id: result.insertedId })

  return {
    success: true,
    data: doc ? serialize(doc) : null,
  }
}

// ─── Update ────────────────────────────────────────────────────
export async function updateProject(id: string, data: Partial<ProjectFormData>) {
  if (!ObjectId.isValid(id)) return null

  const db = await getDatabase()

  const result = await db.collection(COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: "after" }
  )

  return result ? { success: true, data: serialize(result) } : null
}

// ─── Delete ────────────────────────────────────────────────────
export async function deleteProject(id: string) {
  if (!ObjectId.isValid(id)) return null

  const db = await getDatabase()

  const result = await db.collection(COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status: "deleted", updatedAt: new Date() } },
    { returnDocument: "after" }
  )

  return result ? serialize(result) : null
}