// src/lib/models/contact.ts
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"
import type {
  Market,
  ProductFocus,
} from "@/lib/enums"

const COLLECTION = "contacts"

export interface CategoryRef {
  _id: string
  name: string
}

// ─── Schema ───────────────────────────────────────────────────
export interface ContactDocument {
  _id: string
  customerSegment: CategoryRef        // stored as { _id, name } — same as master/sub
  customerMasterCategory: CategoryRef
  customerSubCategory: CategoryRef

  companyName: string
  contactName: string
  designation: string
  decisionLevel: string

  market: Market
  productFocus: ProductFocus[]
  notes: string

  email: string
  mobile: string
  tel: string
  whatsApp: string
  website: string
  officeAddress: string

  status: "active" | "inactive" | "deleted"
  createdAt: Date
  updatedAt: Date
}

export interface ContactFormData
  extends Omit<ContactDocument, "_id" | "createdAt" | "updatedAt" | "status"> {}

export interface QueryFilters {
  search?: string
  customerSegment?: string
  customerMasterCategory?: string
  customerSubCategory?: string
  market?: string
  productFocus?: string
  status?: "active" | "inactive"
  [key: string]: string | undefined
}

// ─── Ensure indexes ───────────────────────────────────────────
export async function ensureIndexes() {
  const db = await getDatabase()
  const col = db.collection(COLLECTION)

  await Promise.all([
    col.createIndex({ companyName: 1 }),
    col.createIndex({ contactName: 1 }),
    col.createIndex({ "customerSegment._id": 1 }),
    col.createIndex({ market: 1 }),
    col.createIndex({ status: 1 }),

    col.createIndex(
      { "customerSegment._id": 1, market: 1, status: 1 },
      { name: "idx_segment_market_status" }
    ),

    col.createIndex(
      {
        companyName: "text",
        contactName: "text",
        email: "text",
        officeAddress: "text",
      },
      { name: "idx_text_search" }
    ),

    col.createIndex({ createdAt: -1 }, { name: "idx_createdAt" }),

    col.createIndex({ productFocus: 1 }, { name: "idx_productFocus" }),
  ])
}

// ─── Serialize ────────────────────────────────────────────────
function serialize(doc: any): ContactDocument {
  return {
    ...doc,
    _id: doc._id.toString(),
  }
}

// ─── Build Query ──────────────────────────────────────────────
function buildQuery(filters: QueryFilters): Record<string, any> {
  const query: Record<string, any> = {
    status: { $ne: "deleted" },
  }

  if (filters.search && filters.search.length >= 3) {
    query.$text = { $search: filters.search }
  }

  // Filter by segment _id nested field
  if (filters.customerSegment) query["customerSegment._id"] = filters.customerSegment
  if (filters.customerMasterCategory) query["customerMasterCategory._id"] = filters.customerMasterCategory
  if (filters.customerSubCategory) query["customerSubCategory._id"] = filters.customerSubCategory
  if (filters.market) query.market = filters.market

  if (filters.productFocus) {
    query.productFocus = { $in: [filters.productFocus] }
  }

  if (filters.status) query.status = filters.status

  return query
}

// ─── CRUD ─────────────────────────────────────────────────────
export async function getContacts(
  filters: QueryFilters = {},
  sort: { field: string; order: 1 | -1 } = {
    field: "createdAt",
    order: -1,
  },
  page = 1,
  limit = 50
) {
  const db = await getDatabase()
  const col = db.collection(COLLECTION)

  const query = buildQuery(filters)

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
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      limit,
    },
  }
}

export async function getContactById(id: string) {
  if (!ObjectId.isValid(id)) return null

  const db = await getDatabase()
  const doc = await db.collection(COLLECTION).findOne({
    _id: new ObjectId(id),
  })

  return doc ? serialize(doc) : null
}

export async function createContact(data: ContactFormData) {
  const db = await getDatabase()
  const now = new Date()

  const result = await db.collection(COLLECTION).insertOne({
    ...data,
    status: "active",
    createdAt: now,
    updatedAt: now,
  })

  const doc = await db.collection(COLLECTION).findOne({
    _id: result.insertedId,
  })

  return {
    success: true,
    data: doc ? serialize(doc) : null,
  }
}

export async function updateContact(
  id: string,
  data: Partial<ContactFormData>
) {
  if (!ObjectId.isValid(id)) return null

  const db = await getDatabase()

  const result = await db.collection(COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...data,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  )

  return result ? serialize(result) : null
}

export async function deleteContact(id: string) {
  if (!ObjectId.isValid(id)) return null

  const db = await getDatabase()

  const result = await db.collection(COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        status: "deleted",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  )

  return result ? serialize(result) : null
}