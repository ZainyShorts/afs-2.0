import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface EmbedRef {
  _id:  string
  name: string
}

export interface CustomerRole {
  _id:            ObjectId
  name:           string
  segment:        EmbedRef
  masterCategory: EmbedRef
  subCategory:    EmbedRef
  createdAt:      Date
  updatedAt:      Date
}

// ─── Collection accessor ──────────────────────────────────────────
export function getCustomerRoleCollection(db: Db): Collection<CustomerRole> {
  return db.collection<CustomerRole>("customerRoles")
}

// ─── Ensure indexes ───────────────────────────────────────────────
export async function ensureCustomerRoleIndexes(db: Db) {
  const col = getCustomerRoleCollection(db)
  // Unique name per sub category
  await col.createIndex({ "subCategory._id": 1, name: 1 }, { unique: true })
  await col.createIndex({ "subCategory._id": 1 })
  await col.createIndex({ "masterCategory._id": 1 })
  await col.createIndex({ "segment._id": 1 })
}

// ─── CRUD helpers ─────────────────────────────────────────────────

export async function findAllCustomerRoles(
  db:            Db,
  search?:       string,
  subCategoryId?: string
): Promise<CustomerRole[]> {
  const col    = getCustomerRoleCollection(db)
  const filter: Record<string, unknown> = {}
  if (subCategoryId) filter["subCategory._id"] = subCategoryId
  if (search)        filter.name = { $regex: search, $options: "i" }
  return col.find(filter).sort({ createdAt: -1 }).toArray()
}

export async function createCustomerRole(
  db:            Db,
  name:          string,
  segment:       EmbedRef,
  masterCategory: EmbedRef,
  subCategory:   EmbedRef
): Promise<CustomerRole> {
  const col = getCustomerRoleCollection(db)
  const now = new Date()
  const doc: CustomerRole = {
    _id:            new ObjectId(),
    name:           name.trim(),
    segment,
    masterCategory,
    subCategory,
    createdAt:      now,
    updatedAt:      now,
  }
  await col.insertOne(doc)
  return doc
}

export async function updateCustomerRole(
  db:   Db,
  id:   string,
  name: string
): Promise<CustomerRole | null> {
  const col    = getCustomerRoleCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteCustomerRole(
  db: Db,
  id: string
): Promise<boolean> {
  const col    = getCustomerRoleCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

/** Duplicate check within the same sub category. */
export async function customerRoleNameExists(
  db:            Db,
  name:          string,
  subCategoryId: string,
  excludeId?:    string
): Promise<boolean> {
  const col    = getCustomerRoleCollection(db)
  const filter: Record<string, unknown> = {
    "subCategory._id": subCategoryId,
    name:              { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}