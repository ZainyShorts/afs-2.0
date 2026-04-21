import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface SegmentRef {
  _id:  string   // stored as string for easier embed querying
  name: string
}

export interface CustomerMasterCategory {
  _id:       ObjectId
  name:      string
  segment:   SegmentRef
  createdAt: Date
  updatedAt: Date
}

// ─── Collection accessor ──────────────────────────────────────────
export function getCustomerMasterCategoryCollection(
  db: Db
): Collection<CustomerMasterCategory> {
  return db.collection<CustomerMasterCategory>("customerMasterCategories")
}

// ─── Ensure indexes ───────────────────────────────────────────────
export async function ensureCustomerMasterCategoryIndexes(db: Db) {
  const col = getCustomerMasterCategoryCollection(db)
  // Unique per segment: same name can exist in different segments
  await col.createIndex({ "segment._id": 1, name: 1 }, { unique: true })
  await col.createIndex({ "segment._id": 1 })
}

// ─── CRUD helpers ─────────────────────────────────────────────────

export async function findAllCustomerMasterCategories(
  db:        Db,
  search?:   string,
  segmentId?: string
): Promise<CustomerMasterCategory[]> {
  const col    = getCustomerMasterCategoryCollection(db)
  const filter: Record<string, unknown> = {}
  if (segmentId) filter["segment._id"] = segmentId
  if (search)    filter.name = { $regex: search, $options: "i" }
  return col.find(filter).sort({ createdAt: -1 }).toArray()
}

export async function createCustomerMasterCategory(
  db:      Db,
  name:    string,
  segment: SegmentRef
): Promise<CustomerMasterCategory> {
  const col = getCustomerMasterCategoryCollection(db)
  const now = new Date()
  const doc: CustomerMasterCategory = {
    _id:       new ObjectId(),
    name:      name.trim(),
    segment,
    createdAt: now,
    updatedAt: now,
  }
  await col.insertOne(doc)
  return doc
}

export async function updateCustomerMasterCategory(
  db:   Db,
  id:   string,
  name: string
): Promise<CustomerMasterCategory | null> {
  const col    = getCustomerMasterCategoryCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteCustomerMasterCategory(
  db: Db,
  id: string
): Promise<boolean> {
  const col    = getCustomerMasterCategoryCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

/** Case-insensitive duplicate check within the same segment. */
export async function customerMasterCategoryNameExists(
  db:         Db,
  name:       string,
  segmentId:  string,
  excludeId?: string
): Promise<boolean> {
  const col    = getCustomerMasterCategoryCollection(db)
  const filter: Record<string, unknown> = {
    "segment._id": segmentId,
    name:          { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}