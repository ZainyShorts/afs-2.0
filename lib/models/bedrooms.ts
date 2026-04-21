import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"

// ─── Interface ─────────────────────────────────────────────

export interface IBedroom {
  _id?: ObjectId
  count: number
  label: string
  createdAt?: Date
  updatedAt?: Date
}

// ─── Collection Helper ─────────────────────────────────────

const COLLECTION = "bedrooms"

async function getCollection() {
  const db = await getDatabase()
  return db.collection<IBedroom>(COLLECTION)
}

// ─── CRUD Operations ──────────────────────────────────────

// Create Bedroom
export async function createBedroom(data: IBedroom) {
  const col = await getCollection()

  const now = new Date()

  const result = await col.insertOne({
    ...data,
    createdAt: now,
    updatedAt: now,
  })

  return result
}

// Get All Bedrooms
export async function getBedrooms() {
  const col = await getCollection()
  return col.find({}).sort({ createdAt: -1 }).toArray()
}

// Get Bedroom by ID
export async function getBedroomById(id: string) {
  const col = await getCollection()
  return col.findOne({ _id: new ObjectId(id) })
}

// Update Bedroom
export async function updateBedroom(id: string, data: Partial<IBedroom>) {
  const col = await getCollection()

  return col.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...data,
        updatedAt: new Date(),
      },
    }
  )
}

// Delete Bedroom
export async function deleteBedroom(id: string) {
  const col = await getCollection()
  return col.deleteOne({ _id: new ObjectId(id) })
}

// ─── Unique Constraint (Manual Check) ─────────────────────

// Since MongoDB native doesn't enforce schema like Mongoose,
// you should manually check duplicates before insert:

export async function bedroomExists(count: number, label: string) {
  const col = await getCollection()
  return col.findOne({ count, label })
}