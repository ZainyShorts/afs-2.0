import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface MarketingSource {
  _id:               ObjectId
  name:              string
  marketingMethodId: ObjectId      // parent FK
  createdAt:         Date
  updatedAt:         Date
}

export interface MarketingSourcePopulated extends Omit<MarketingSource, "marketingMethodId"> {
  marketingMethod: { _id: ObjectId; name: string } | null
}

// ─── Collection ───────────────────────────────────────────────────
export function getMarketingSourceCollection(db: Db): Collection<MarketingSource> {
  return db.collection<MarketingSource>("marketingSources")
}

// ─── Indexes ──────────────────────────────────────────────────────
export async function ensureMarketingSourceIndexes(db: Db) {
  const col = getMarketingSourceCollection(db)
  await Promise.all([
    col.createIndex({ marketingMethodId: 1 }),
    col.createIndex({ name: 1, marketingMethodId: 1 }, { unique: true }),
  ])
}

// ─── CRUD ─────────────────────────────────────────────────────────
export async function findAllMarketingSources(
  db:               Db,
  search?:          string,
  marketingMethodId?: string
): Promise<MarketingSourcePopulated[]> {
  const col = getMarketingSourceCollection(db)

  const match: Record<string, unknown> = {}
  if (search)             match.name              = { $regex: search, $options: "i" }
  if (marketingMethodId)  match.marketingMethodId = new ObjectId(marketingMethodId)

  return col
    .aggregate<MarketingSourcePopulated>([
      { $match: match },
      {
        $lookup: {
          from:         "marketingMethods",
          localField:   "marketingMethodId",
          foreignField: "_id",
          as:           "marketingMethodArr",
        },
      },
      {
        $addFields: {
          marketingMethod: { $arrayElemAt: ["$marketingMethodArr", 0] },
        },
      },
      { $unset: "marketingMethodArr" },
      { $sort: { name: 1 } },
    ])
    .toArray()
}

export async function findMarketingSourcesByMethodId(
  db:               Db,
  marketingMethodId: string
): Promise<MarketingSource[]> {
  const col = getMarketingSourceCollection(db)
  return col.find({ marketingMethodId: new ObjectId(marketingMethodId) }).toArray()
}

export async function countMarketingSourcesByMethodId(
  db:               Db,
  marketingMethodId: string
): Promise<number> {
  const col = getMarketingSourceCollection(db)
  return col.countDocuments({ marketingMethodId: new ObjectId(marketingMethodId) })
}

export async function createMarketingSource(
  db:               Db,
  name:             string,
  marketingMethodId: string
): Promise<MarketingSource> {
  const col = getMarketingSourceCollection(db)
  const now = new Date()
  const doc: MarketingSource = {
    _id:               new ObjectId(),
    name:              name.trim(),
    marketingMethodId: new ObjectId(marketingMethodId),
    createdAt:         now,
    updatedAt:         now,
  }
  await col.insertOne(doc)
  return doc
}

export async function updateMarketingSource(
  db:               Db,
  id:               string,
  name:             string,
  marketingMethodId: string
): Promise<MarketingSource | null> {
  const col    = getMarketingSourceCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        name:              name.trim(),
        marketingMethodId: new ObjectId(marketingMethodId),
        updatedAt:         new Date(),
      },
    },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteMarketingSource(db: Db, id: string): Promise<boolean> {
  const col    = getMarketingSourceCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

export async function marketingSourceNameExistsInMethod(
  db:               Db,
  name:             string,
  marketingMethodId: string,
  excludeId?:        string
): Promise<boolean> {
  const col    = getMarketingSourceCollection(db)
  const filter: Record<string, unknown> = {
    name:              { $regex: `^${escapeRegex(name.trim())}$`, $options: "i" },
    marketingMethodId: new ObjectId(marketingMethodId),
  }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return !!(await col.findOne(filter))
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}