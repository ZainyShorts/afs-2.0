/**
 * lib/db/facilities-amenities.ts
 *
 * MongoDB-backed store using the native MongoDB driver.
 * Requires MONGODB_URI in your environment variables.
 *
 * Drop-in replacement for the in-memory version —
 * the API routes import only the exported functions below.
 */

import { MongoClient, ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────

export interface Item {
  _id: string
  name: string
  createdAt: string
  updatedAt: string
}

// Internal MongoDB document shapes
interface MongoFacility {
  _id: ObjectId
  name: string
  createdAt: Date
  updatedAt: Date
}

interface MongoAmenity {
  _id: ObjectId
  name: string
  createdAt: Date
  updatedAt: Date
}

interface MongoSubFacility {
  _id: ObjectId
  name: string
  createdAt: Date
  updatedAt: Date
}

interface MongoSubAmenity {
  _id: ObjectId
  name: string
  createdAt: Date
  updatedAt: Date
}

// ─── Connection ───────────────────────────────────────────────────

const uri = process.env.MONGODB_URI!
if (!uri) throw new Error("MONGODB_URI environment variable is not set")

let client: MongoClient
let db: Db

async function getDb(): Promise<Db> {
  if (db) return db
  if (!client) {
    client = new MongoClient(uri)
    await client.connect()
  }
  db = client.db("property_management")
  return db
}

// Collection getters
async function facilitiesCol(): Promise<Collection<MongoFacility>> {
  return (await getDb()).collection<MongoFacility>("projectFacilities")
}

async function amenitiesCol(): Promise<Collection<MongoAmenity>> {
  return (await getDb()).collection<MongoAmenity>("projectAmenities")
}

async function subFacilitiesCol(): Promise<Collection<MongoSubFacility>> {
  return (await getDb()).collection<MongoSubFacility>("projectSub_facilities")
}

async function subAmenitiesCol(): Promise<Collection<MongoSubAmenity>> {
  return (await getDb()).collection<MongoSubAmenity>("projectSub_amenities")
}

// ─── Helpers ──────────────────────────────────────────────────────

// ─── Helpers ──────────────────────────────────────────────────────

function toDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === "string") return value
  return new Date().toISOString()
}

function toItem(doc: MongoFacility | MongoAmenity | MongoSubFacility | MongoSubAmenity): Item {
  return {
    _id: doc._id.toHexString(),
    name: doc.name,
    createdAt: toDate(doc.createdAt),
    updatedAt: toDate(doc.updatedAt),
  }
}
function searchFilter(search?: string) {
  if (!search) return {}
  return { name: { $regex: search, $options: "i" } }
}

// ─── Facilities ───────────────────────────────────────────────────

export async function getFacilities(search?: string): Promise<Item[]> {
  const col = await facilitiesCol()
  const docs = await col.find(searchFilter(search)).sort({ createdAt: -1 }).limit(10).toArray()
  return docs.map(toItem)
}

export async function getFacilityById(id: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await facilitiesCol()
  const doc = await col.findOne({ _id: new ObjectId(id) })
  return doc ? toItem(doc) : null
}

export async function createFacility(name: string): Promise<Item> {
  const col = await facilitiesCol()
  const now = new Date()
  const result = await col.insertOne({
    _id: new ObjectId(),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  })
  return {
    _id: result.insertedId.toHexString(),
    name: name.trim(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  }
}

export async function updateFacility(id: string, name: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await facilitiesCol()
  const now = new Date()
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: now } },
    { returnDocument: "after" }
  )
  return result ? toItem(result) : null
}

export async function deleteFacility(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false
  const col = await facilitiesCol()
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

// ─── Amenities ────────────────────────────────────────────────────

export async function getAmenities(search?: string): Promise<Item[]> {
  const col = await amenitiesCol()
  const docs = await col.find(searchFilter(search)).sort({ createdAt: -1 }).limit(10).toArray()
  return docs.map(toItem)
}

export async function getAmenityById(id: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await amenitiesCol()
  const doc = await col.findOne({ _id: new ObjectId(id) })
  return doc ? toItem(doc) : null
}

export async function createAmenity(name: string): Promise<Item> {
  const col = await amenitiesCol()
  const now = new Date()
  const result = await col.insertOne({
    _id: new ObjectId(),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  })
  return {
    _id: result.insertedId.toHexString(),
    name: name.trim(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  }
}

export async function updateAmenity(id: string, name: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await amenitiesCol()
  const now = new Date()
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: now } },
    { returnDocument: "after" }
  )
  return result ? toItem(result) : null
}

export async function deleteAmenity(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false
  const col = await amenitiesCol()
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

// ─── Sub-Facilities ───────────────────────────────────────────────

export async function getSubFacilities(search?: string): Promise<Item[]> {
  const col = await subFacilitiesCol()
  const docs = await col.find(searchFilter(search)).sort({ createdAt: -1 }).limit(10).toArray()
  return docs.map(toItem)
}

export async function getSubFacilityById(id: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await subFacilitiesCol()
  const doc = await col.findOne({ _id: new ObjectId(id) })
  return doc ? toItem(doc) : null
}

export async function createSubFacility(name: string): Promise<Item> {
  const col = await subFacilitiesCol()
  const now = new Date()
  const result = await col.insertOne({
    _id: new ObjectId(),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  })
  return {
    _id: result.insertedId.toHexString(),
    name: name.trim(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  }
}

export async function updateSubFacility(id: string, name: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await subFacilitiesCol()
  const now = new Date()
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: now } },
    { returnDocument: "after" }
  )
  return result ? toItem(result) : null
}

export async function deleteSubFacility(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false
  const col = await subFacilitiesCol()
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

// ─── Sub-Amenities ────────────────────────────────────────────────

export async function getSubAmenities(search?: string): Promise<Item[]> {
  const col = await subAmenitiesCol()
  const docs = await col.find(searchFilter(search)).sort({ createdAt: -1 }).limit(10).toArray()
  return docs.map(toItem)
}

export async function getSubAmenityById(id: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await subAmenitiesCol()
  const doc = await col.findOne({ _id: new ObjectId(id) })
  return doc ? toItem(doc) : null
}

export async function createSubAmenity(name: string): Promise<Item> {
  const col = await subAmenitiesCol()
  const now = new Date()
  const result = await col.insertOne({
    _id: new ObjectId(),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
  })
  return {
    _id: result.insertedId.toHexString(),
    name: name.trim(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  }
}

export async function updateSubAmenity(id: string, name: string): Promise<Item | null> {
  if (!ObjectId.isValid(id)) return null
  const col = await subAmenitiesCol()
  const now = new Date()
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { name: name.trim(), updatedAt: now } },
    { returnDocument: "after" }
  )
  return result ? toItem(result) : null
}

export async function deleteSubAmenity(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false
  const col = await subAmenitiesCol()
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}