import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"

// ─── Interface ─────────────────────────────────────────────

export interface IAdditionalRoomSub {
  _id?: ObjectId
  name: string
  masterCategory: ObjectId
  createdAt?: Date
  updatedAt?: Date
}

// ─── Collection Helper ─────────────────────────────────────

const COLLECTION = "additional_room_subs"

async function getCollection() {
  const db = await getDatabase()
  return db.collection<IAdditionalRoomSub>(COLLECTION)
}

// ─── CRUD Operations ──────────────────────────────────────

// Create
export async function createAdditionalRoomSub(data: {
  name: string
  masterCategory: string
}) {
  const col = await getCollection()

  const now = new Date()

  const result = await col.insertOne({
    name: data.name.trim(),
    masterCategory: new ObjectId(data.masterCategory),
    createdAt: now,
    updatedAt: now,
  })

  return result
}

// Get All
export async function getAdditionalRoomSubs() {
  const col = await getCollection()
  return col.find({}).sort({ createdAt: -1 }).toArray()
}

// Get By ID
export async function getAdditionalRoomSubById(id: string) {
  const col = await getCollection()
  return col.findOne({ _id: new ObjectId(id) })
}

// Get By Master Category
export async function getSubsByMaster(masterId: string) {
  const col = await getCollection()
  return col
    .find({ masterCategory: new ObjectId(masterId) })
    .toArray()
}

// Update
export async function updateAdditionalRoomSub(
  id: string,
  data: {
    name?: string
    masterCategory?: string
  }
) {
  const col = await getCollection()

  return col.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.masterCategory && {
          masterCategory: new ObjectId(data.masterCategory),
        }),
        updatedAt: new Date(),
      },
    }
  )
}

// Delete
export async function deleteAdditionalRoomSub(id: string) {
  const col = await getCollection()
  return col.deleteOne({ _id: new ObjectId(id) })
}

// ─── Helpers ──────────────────────────────────────────────

// Check duplicate (name + masterCategory)
export async function additionalRoomSubExists(
  name: string,
  masterCategory: string
) {
  const col = await getCollection()
  return col.findOne({
    name: name.trim(),
    masterCategory: new ObjectId(masterCategory),
  })
}