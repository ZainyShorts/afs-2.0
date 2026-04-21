import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface LeadStatus {
  _id:       ObjectId
  name:      string
  order:     number     // for display ordering
  isDefault: boolean    // pre-seeded statuses
  createdAt: Date
  updatedAt: Date
}

// ─── Pre-seeded statuses ──────────────────────────────────────────
const DEFAULT_STATUSES = [
  "New Lead",
  "Contacted",
  "Qualified",
  "Site Visit Scheduled",
  "Site Visit Done",
  "Negotiation",
  "Closed Won",
  "Closed Lost",
  "Pending",
]

// ─── Collection ───────────────────────────────────────────────────
export function getLeadStatusCollection(db: Db): Collection<LeadStatus> {
  return db.collection<LeadStatus>("leadStatuses")
}

// ─── Indexes + Seed ───────────────────────────────────────────────
export async function ensureLeadStatusIndexesAndSeed(db: Db) {
  const col = getLeadStatusCollection(db)
  await col.createIndex(
    { name: 1 },
    { unique: true, collation: { locale: "en", strength: 2 } }
  )
  await col.createIndex({ order: 1 })

  // Seed defaults if collection is empty
  const count = await col.countDocuments()
  if (count === 0) {
    const now  = new Date()
    const docs = DEFAULT_STATUSES.map((name, i) => ({
      _id:       new ObjectId(),
      name,
      order:     i + 1,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    }))
    await col.insertMany(docs)
  }
}

// ─── CRUD ─────────────────────────────────────────────────────────
export async function findAllLeadStatuses(
  db:      Db,
  search?: string
): Promise<LeadStatus[]> {
  const col    = getLeadStatusCollection(db)
  const filter = search ? { name: { $regex: search, $options: "i" } } : {}
  return col.find(filter).sort({ order: 1, name: 1 }).toArray()
}

export async function createLeadStatus(
  db:   Db,
  name: string
): Promise<LeadStatus> {
  const col   = getLeadStatusCollection(db)
  const count = await col.countDocuments()
  const now   = new Date()
  const doc: LeadStatus = {
    _id:       new ObjectId(),
    name:      name.trim(),
    order:     count + 1,
    isDefault: false,
    createdAt: now,
    updatedAt: now,
  }
  await col.insertOne(doc)
  return doc
}

export async function updateLeadStatus(
  db:   Db,
  id:   string,
  name: string
): Promise<LeadStatus | null> {
  const col    = getLeadStatusCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteLeadStatus(db: Db, id: string): Promise<boolean> {
  const col    = getLeadStatusCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

export async function leadStatusNameExists(
  db:         Db,
  name:       string,
  excludeId?: string
): Promise<boolean> {
  const col    = getLeadStatusCollection(db)
  const filter: Record<string, unknown> = {
    name: { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}