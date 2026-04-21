import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"

// ─── Interface ─────────────────────────────────────────────

export interface IAdditionalRoomMaster {
  _id?: ObjectId
  name: string
  createdAt?: Date
  updatedAt?: Date
}

// ─── Collection Helper ─────────────────────────────────────

const COLLECTION = "additional_room_masters"

async function getCollection() {
  const db = await getDatabase()
  return db.collection<IAdditionalRoomMaster>(COLLECTION)
}

// ─── CRUD Operations ──────────────────────────────────────

// Create
export async function createAdditionalRoom(data: IAdditionalRoomMaster) {
  const col = await getCollection()

  const now = new Date()

  const result = await col.insertOne({
    name: data.name.trim(),
    createdAt: now,
    updatedAt: now,
  })

  return result
}

// Get All
export async function getAdditionalRooms() {
  const col = await getCollection()
  return col.find({}).sort({ createdAt: -1 }).toArray()
}

// Get By ID
export async function getAdditionalRoomById(id: string) {
  const col = await getCollection()
  return col.findOne({ _id: new ObjectId(id) })
}

// Update
export async function updateAdditionalRoom(
  id: string,
  data: Partial<IAdditionalRoomMaster>
) {
  const col = await getCollection()

  return col.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...(data.name && { name: data.name.trim() }),
        updatedAt: new Date(),
      },
    }
  )
}

// Delete
export async function deleteAdditionalRoom(id: string) {
  const col = await getCollection()
  return col.deleteOne({ _id: new ObjectId(id) })
}

// ─── Helpers ──────────────────────────────────────────────

// Check if name already exists (for uniqueness)
export async function additionalRoomExists(name: string) {
  const col = await getCollection()
  return col.findOne({ name: name.trim() })
}

// Text Search (replacement for Schema.index({ name: "text" }))
export async function searchAdditionalRooms(query: string) {
  const col = await getCollection()
  return col
    .find({ $text: { $search: query } })
    .toArray()
}