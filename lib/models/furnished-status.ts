import { getDatabase } from "../mongodb"
import { ObjectId }    from "mongodb"

const COLL = "furnished_statuses"

export interface FurnishedStatusDoc {
  _id?:      string
  name:      string
  createdAt: string
  updatedAt: string
}

export interface FurnishedStatusFormData {
  name: string
}

async function col() {
  const db = await getDatabase()
  return db.collection(COLL)
}

export async function ensureIndexes() {
  try {
    const c = await col()
    await c.createIndex({ name: 1 }, { unique: true })
  } catch (error) {
    console.error("Error creating furnished-status indexes:", error)
    throw error
  }
}

export async function getFurnishedStatuses(
  filters: { search?: string },
  page  = 1,
  limit = 50,
) {
  try {
    const c     = await col()
    const query: Record<string, any> = {}

    if (filters.search) query.name = { $regex: filters.search, $options: "i" }

    const total = await c.countDocuments(query)
    const data  = await c
      .find(query)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    return {
      data: data.map(d => ({ ...d, _id: d._id.toString() })),
      pagination: { total, page, pages: Math.ceil(total / limit), limit },
    }
  } catch (error) {
    console.error("Error fetching furnished statuses:", error)
    throw error
  }
}

export async function createFurnishedStatus(data: FurnishedStatusFormData) {
  try {
    const c   = await col()
    const now = new Date().toISOString()
    const doc = { name: data.name.trim(), createdAt: now, updatedAt: now }
    const res = await c.insertOne(doc)
    return { ...doc, _id: res.insertedId.toString() }
  } catch (error: any) {
    if (error.code === 11000) throw new Error("A status with this name already exists.")
    console.error("Error creating furnished status:", error)
    throw error
  }
}

export async function getFurnishedStatusById(id: string) {
  try {
    const c   = await col()
    const doc = await c.findOne({ _id: new ObjectId(id) })
    if (!doc) return null
    return { ...doc, _id: doc._id.toString() }
  } catch (error) {
    console.error("Error fetching furnished status:", error)
    throw error
  }
}

export async function updateFurnishedStatus(id: string, data: FurnishedStatusFormData) {
  try {
    const c   = await col()
    const now = new Date().toISOString()
    await c.updateOne(
      { _id: new ObjectId(id) },
      { $set: { name: data.name.trim(), updatedAt: now } },
    )
    return getFurnishedStatusById(id)
  } catch (error: any) {
    if (error.code === 11000) throw new Error("A status with this name already exists.")
    console.error("Error updating furnished status:", error)
    throw error
  }
}

export async function deleteFurnishedStatus(id: string) {
  try {
    const c = await col()
    await c.deleteOne({ _id: new ObjectId(id) })
    return { success: true }
  } catch (error) {
    console.error("Error deleting furnished status:", error)
    throw error
  }
}