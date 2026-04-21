import { getDatabase } from "../mongodb"
import { ObjectId } from "mongodb"

const COLL = "projectInventory"

export interface ProjectInventoryDoc {
  _id?: string

  // Project Details
  locationId: string
  locationName?: string
  projectId: string
  projectName?: string
  propertyAssetClassId: string
  propertyAssetClassName?: string
  propertyMasterCategoryId: string
  propertyMasterCategoryName?: string
  propertySubCategoryId: string
  propertySubCategoryName?: string

  // Customer Purpose
  purposeId: string
  purposeName?: string
  subPurposeId: string
  subPurposeName?: string
  marketingRights: string
  customerRemarks: string

  // Unit Size
  unitNumber: string
  plotSqFt: number | ""
  buaSqFt: number | ""

  // Unit Design
  unitFloor: number | ""
  unitInterior: string
  unitExterior: string
  unitDesignView: string
  furnishedStatus: "Furnished" | "Unfurnished" | ""
  unitView: string

  // Unit Outdoor Area
  balconyId: string
  balconyName?: string
  terraceId: string
  terraceName?: string

  // Unit Bedroom
  numberOfBedroomsId: string
  numberOfBedroomsName?: string
  additionalRoom1MasterId: string
  additionalRoom1MasterName?: string
  additionalRoom1SubId: string
  additionalRoom1SubName?: string
  additionalRoom2MasterId: string
  additionalRoom2MasterName?: string 
    supplierTypeName?: string        // ← ADD 
      supplierSubTypeName?: string     // ← ADD
  additionalRoom2SubId: string
  additionalRoom2SubName?: string
  additionalRoom3MasterId: string
  additionalRoom3MasterName?: string
  additionalRoom3SubId: string
  additionalRoom3SubName?: string
  additionalRoom4MasterId: string
  additionalRoom4MasterName?: string
  additionalRoom4SubId: string
  additionalRoom4SubName?: string
  numberOfWashrooms: number | ""

  // Unit Cost AED
  perSqFt: number | ""
  totalAmount: number | ""

  // Developer Price AED
  payment1: number | ""
  paymentPlan2: number | ""
  paymentPlan3: number | ""

  // Resale Price AED
  purchasePrice: number | ""
  currentMarketPrice: number | ""
  askingPriceResale: number | ""

  // Rental Price AED
  marketRate: number | ""
  askingPriceRental: number | ""

  // Unit Payment Plan AED
  paidToDeveloper: number | ""
  premiumLoss: number | ""
  payableToDeveloper: number | ""

  // Supplier Details
  supplierDate: string
  supplierType: string
  supplierSubType: string
  supplierName: string

  status: "active" | "inactive"
  createdAt: string
  updatedAt: string
}

async function col() {
  const db = await getDatabase()
  return db.collection(COLL)
}

export async function ensureIndexes() {
  try {
    const c = await col()
    await c.createIndex({ locationId: 1 })
    await c.createIndex({ projectId: 1 })
    await c.createIndex({ status: 1 })
    await c.createIndex({ unitNumber: "text", supplierName: "text", customerRemarks: "text" })
  } catch (error) {
    console.error("Error creating indexes:", error)
    throw error
  }
}

export async function getInventories(
  filters: { search?: string; status?: string; projectId?: string; locationId?: string },
  sort: { field: string; order: 1 | -1 },
  page: number,
  limit: number
) {
  try {
    const c = await col()
    const query: Record<string, any> = {}

    if (filters.search && filters.search.length >= 3) {
      query.$or = [
        { unitNumber:      { $regex: filters.search, $options: "i" } },
        { supplierName:    { $regex: filters.search, $options: "i" } },
        { locationName:    { $regex: filters.search, $options: "i" } },
        { projectName:     { $regex: filters.search, $options: "i" } },
        { customerRemarks: { $regex: filters.search, $options: "i" } },
      ]
    }
    if (filters.status)     query.status     = filters.status
    if (filters.projectId)  query.projectId  = filters.projectId
    if (filters.locationId) query.locationId = filters.locationId

    const total = await c.countDocuments(query)
    const data = await c
      .find(query)
      .sort({ [sort.field]: sort.order })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    return {
      data: data.map((d) => ({ ...d, _id: d._id.toString() })),
      pagination: { total, page, pages: Math.ceil(total / limit), limit },
    }
  } catch (error) {
    console.error("Error fetching inventories:", error)
    throw error
  }
}

export async function createInventory(
  data: Omit<ProjectInventoryDoc, "_id" | "createdAt" | "updatedAt">
) {
  try {
    const c = await col()
    const now = new Date().toISOString()
    const res = await c.insertOne({ ...data, createdAt: now, updatedAt: now })
    return { ...data, _id: res.insertedId.toString(), createdAt: now, updatedAt: now }
  } catch (error) {
    console.error("Error creating inventory:", error)
    throw error
  }
}

export async function getInventoryById(id: string) {
  try {
    const c = await col()
    const doc = await c.findOne({ _id: new ObjectId(id) })
    if (!doc) return null
    return { ...doc, _id: doc._id.toString() }
  } catch (error) {
    console.error("Error fetching inventory:", error)
    throw error
  }
}

export async function updateInventory(id: string, data: Partial<ProjectInventoryDoc>) {
  try {
    const c = await col()
    const now = new Date().toISOString()
    const { _id, createdAt, ...rest } = data as any
    await c.updateOne({ _id: new ObjectId(id) }, { $set: { ...rest, updatedAt: now } })
    return getInventoryById(id)
  } catch (error) {
    console.error("Error updating inventory:", error)
    throw error
  }
}

export async function deleteInventory(id: string) {
  try {
    const c = await col()
    await c.deleteOne({ _id: new ObjectId(id) })
    return { success: true }
  } catch (error) {
    console.error("Error deleting inventory:", error)
    throw error
  }
}