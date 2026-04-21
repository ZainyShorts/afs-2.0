import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface EmbedRef {
  _id:  string
  name: string
}

export interface CustomerSubCategory {
  _id:            ObjectId
  name:           string
  segment:        EmbedRef
  masterCategory: EmbedRef
  createdAt:      Date
  updatedAt:      Date
}

// ─── Collection accessor ──────────────────────────────────────────
export function getCustomerSubCategoryCollection(
  db: Db
): Collection<CustomerSubCategory> {
  return db.collection<CustomerSubCategory>("customerSubCategories")
}

// ─── Ensure indexes ───────────────────────────────────────────────
export async function ensureCustomerSubCategoryIndexes(db: Db) {
  const col = getCustomerSubCategoryCollection(db)
  // Unique name per master category
  await col.createIndex({ "masterCategory._id": 1, name: 1 }, { unique: true })
  await col.createIndex({ "masterCategory._id": 1 })
  await col.createIndex({ "segment._id": 1 })
}

// ─── CRUD helpers ─────────────────────────────────────────────────

export async function findAllCustomerSubCategories(
  db:               Db,
  search?:          string,
  masterCategoryId?: string
): Promise<CustomerSubCategory[]> {
  const col    = getCustomerSubCategoryCollection(db)
  const filter: Record<string, unknown> = {}
  if (masterCategoryId) filter["masterCategory._id"] = masterCategoryId
  if (search)           filter.name = { $regex: search, $options: "i" }
  return col.find(filter).sort({ createdAt: -1 }).toArray()
}

export async function createCustomerSubCategory(
  db:             Db,
  name:           string,
  segment:        EmbedRef,
  masterCategory: EmbedRef
): Promise<CustomerSubCategory> {
  const col = getCustomerSubCategoryCollection(db)
  const now = new Date()
  const doc: CustomerSubCategory = {
    _id:            new ObjectId(),
    name:           name.trim(),
    segment,
    masterCategory,
    createdAt:      now,
    updatedAt:      now,
  }
  await col.insertOne(doc)
  return doc
}

export async function updateCustomerSubCategory(
  db:   Db,
  id:   string,
  name: string
): Promise<CustomerSubCategory | null> {
  const col    = getCustomerSubCategoryCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteCustomerSubCategory(
  db: Db,
  id: string
): Promise<boolean> {
  const col    = getCustomerSubCategoryCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

/** Duplicate check within the same master category. */
export async function customerSubCategoryNameExists(
  db:               Db,
  name:             string,
  masterCategoryId: string,
  excludeId?:       string
): Promise<boolean> {
  const col    = getCustomerSubCategoryCollection(db)
  const filter: Record<string, unknown> = {
    "masterCategory._id": masterCategoryId,
    name:                 { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}