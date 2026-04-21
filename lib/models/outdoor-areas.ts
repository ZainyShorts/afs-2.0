import { getDatabase } from "../mongodb"
import { ObjectId }    from "mongodb"

const COLL = "outdoor_areas"

export type OutdoorAreaType = "balcony" | "terrace"

export interface OutdoorAreaDoc {
  _id?:      string
  name:      string
  type:      OutdoorAreaType
  createdAt: string
  updatedAt: string
}

export interface OutdoorAreaFormData {
  name: string
  type: OutdoorAreaType
}

async function col() {
  const db = await getDatabase()
  return db.collection(COLL)
}

export async function ensureIndexes() {
  try {
    const c = await col()
    await c.createIndex({ type: 1 })
    await c.createIndex({ name: 1, type: 1 }, { unique: true })
  } catch (error) {
    console.error("Error creating outdoor-area indexes:", error)
    throw error
  }
}

export async function getOutdoorAreas(
  filters: { type?: OutdoorAreaType; search?: string },
  page  = 1,
  limit = 50,
) {
  try {
    const c = await col()
    const query: Record<string, any> = {}

    if (filters.type)   query.type = filters.type
    if (filters.search) query.name = { $regex: filters.search, $options: "i" }

    const total = await c.countDocuments(query)
    const data  = await c
      .find(query)
      .sort({ type: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    return {
      data: data.map(d => ({ ...d, _id: d._id.toString() })),
      pagination: { total, page, pages: Math.ceil(total / limit), limit },
    }
  } catch (error) {
    console.error("Error fetching outdoor areas:", error)
    throw error
  }
}

export async function createOutdoorArea(data: OutdoorAreaFormData) {
  try {
    const c   = await col()
    const now = new Date().toISOString()
    const doc = { ...data, name: data.name.trim(), createdAt: now, updatedAt: now }
    const res = await c.insertOne(doc)
    return { ...doc, _id: res.insertedId.toString() }
  } catch (error: any) {
    if (error.code === 11000) throw new Error("An entry with this name already exists.")
    console.error("Error creating outdoor area:", error)
    throw error
  }
}

export async function getOutdoorAreaById(id: string) {
  try {
    const c   = await col()
    const doc = await c.findOne({ _id: new ObjectId(id) })
    if (!doc) return null
    return { ...doc, _id: doc._id.toString() }
  } catch (error) {
    console.error("Error fetching outdoor area:", error)
    throw error
  }
}

export async function updateOutdoorArea(id: string, data: Partial<OutdoorAreaFormData>) {
  try {
    const c   = await col()
    const now = new Date().toISOString()
    await c.updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...data, name: data.name?.trim(), updatedAt: now } },
    )
    return getOutdoorAreaById(id)
  } catch (error: any) {
    if (error.code === 11000) throw new Error("An entry with this name already exists.")
    console.error("Error updating outdoor area:", error)
    throw error
  }
}

export async function deleteOutdoorArea(id: string) {
  try {
    const c = await col()
    await c.deleteOne({ _id: new ObjectId(id) })
    return { success: true }
  } catch (error) {
    console.error("Error deleting outdoor area:", error)
    throw error
  }
}