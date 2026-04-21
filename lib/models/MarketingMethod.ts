import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface MarketingMethod {
  _id:       ObjectId
  name:      string
  createdAt: Date
  updatedAt: Date
}

// ─── Collection ───────────────────────────────────────────────────
export function getMarketingMethodCollection(db: Db): Collection<MarketingMethod> {
  return db.collection<MarketingMethod>("marketingMethods")
}

// ─── Indexes ──────────────────────────────────────────────────────
export async function ensureMarketingMethodIndexes(db: Db) {
  const col = getMarketingMethodCollection(db)
  await col.createIndex(
    { name: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  )
}

// ─── CRUD ─────────────────────────────────────────────────────────
export async function findAllMarketingMethods(
  db:      Db,
  search?: string
): Promise<MarketingMethod[]> {
  const col    = getMarketingMethodCollection(db)
  const filter = search ? { name: { $regex: search, $options: "i" } } : {}
  return col.find(filter).sort({ name: 1 }).toArray()
}

export async function findMarketingMethodById(
  db: Db,
  id: string
): Promise<MarketingMethod | null> {
  const col = getMarketingMethodCollection(db)
  return col.findOne({ _id: new ObjectId(id) })
}

export async function createMarketingMethod(
  db:   Db,
  name: string
): Promise<MarketingMethod> {
  const col = getMarketingMethodCollection(db)
  const now = new Date()
  const doc: MarketingMethod = { _id: new ObjectId(), name: name.trim(), createdAt: now, updatedAt: now }
  await col.insertOne(doc)
  return doc
}

export async function updateMarketingMethod(
  db:   Db,
  id:   string,
  name: string
): Promise<MarketingMethod | null> {
  const col    = getMarketingMethodCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteMarketingMethod(db: Db, id: string): Promise<boolean> {
  const col    = getMarketingMethodCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

export async function marketingMethodNameExists(
  db:         Db,
  name:       string,
  excludeId?: string
): Promise<boolean> {
  const col    = getMarketingMethodCollection(db)
  const filter: Record<string, unknown> = {
    name: { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}