import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface CustomerSegment {
  _id:       ObjectId
  name:      string
  createdAt: Date
  updatedAt: Date
}

// ─── Collection accessor ──────────────────────────────────────────
export function getCustomerSegmentCollection(db: Db): Collection<CustomerSegment> {
  return db.collection<CustomerSegment>("customerSegments")
}

// ─── Ensure indexes ───────────────────────────────────────────────
export async function ensureCustomerSegmentIndexes(db: Db) {
  const col = getCustomerSegmentCollection(db)
  await col.createIndex(
    { name: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  )
}

// ─── CRUD helpers ─────────────────────────────────────────────────

export async function findAllCustomerSegments(
  db:      Db,
  search?: string
): Promise<CustomerSegment[]> {
  const col    = getCustomerSegmentCollection(db)
  const filter = search ? { name: { $regex: search, $options: "i" } } : {}
  return col.find(filter).sort({ createdAt: -1 }).toArray()
}

export async function createCustomerSegment(
  db:   Db,
  name: string
): Promise<CustomerSegment> {
  const col = getCustomerSegmentCollection(db)
  const now = new Date()
  const doc: CustomerSegment = {
    _id:       new ObjectId(),
    name:      name.trim(),
    createdAt: now,
    updatedAt: now,
  }
  await col.insertOne(doc)
  return doc
}

export async function updateCustomerSegment(
  db:   Db,
  id:   string,
  name: string
): Promise<CustomerSegment | null> {
  const col    = getCustomerSegmentCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteCustomerSegment(
  db: Db,
  id: string
): Promise<boolean> {
  const col    = getCustomerSegmentCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

export async function customerSegmentNameExists(
  db:         Db,
  name:       string,
  excludeId?: string
): Promise<boolean> {
  const col    = getCustomerSegmentCollection(db)
  const filter: Record<string, unknown> = {
    name: { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}