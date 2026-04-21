import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"


// ─── Collection helpers ────────────────────────────────────────
const col = async (name: string) => {
  const db = await getDatabase()
  return db.collection(name)
}

// ══════════════════════════════════════════════════════════════
//  PROPERTY ASSET CLASS
// ══════════════════════════════════════════════════════════════
export interface AssetClassDoc {
  _id?: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface AssetClassFormData {
  name: string
}

export async function ensureAssetClassIndexes() {
  const c = await col("property_asset_classes")
  await c.createIndex({ name: 1 }, { unique: true })
}

export async function getAssetClasses(
  search?: string,
  page = 1,
  limit = 50
) {
  const c = await col("property_asset_classes")
  const query: any = {}

  if (search && search.length >= 1) {
    query.name = { $regex: search, $options: "i" }
  }

  const total = await c.countDocuments(query)
  const data = await c
    .find(query)
    .sort({ name: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray()

  return {
    data: data.map((d) => ({ ...d, _id: d._id.toString() })),
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  }
}

export async function getAssetClassById(id: string) {
  const c = await col("property_asset_classes")
  const doc = await c.findOne({ _id: new ObjectId(id) })
  if (!doc) return null
  return { ...doc, _id: doc._id.toString() }
}

export async function createAssetClass(data: AssetClassFormData) {
  const c = await col("property_asset_classes")
  const now = new Date().toISOString()

  const res = await c.insertOne({
    name: data.name.trim(),
    createdAt: now,
    updatedAt: now,
  })

  return {
    name: data.name.trim(),
    _id: res.insertedId.toString(),
    createdAt: now,
    updatedAt: now,
  }
}

export async function updateAssetClass(
  id: string,
  data: AssetClassFormData
) {
  const c = await col("property_asset_classes")
  const now = new Date().toISOString()

  await c.updateOne(
    { _id: new ObjectId(id) },
    { $set: { name: data.name.trim(), updatedAt: now } }
  )

  return getAssetClassById(id)
}

export async function deleteAssetClass(id: string) {
  const c = await col("property_asset_classes")
  await c.deleteOne({ _id: new ObjectId(id) })
}

// ══════════════════════════════════════════════════════════════
//  PROPERTY MASTER CATEGORY
// ══════════════════════════════════════════════════════════════
export interface MasterCategoryDoc {
  _id?: string
  name: string
  assetClassId: string
  assetClassName?: string
  createdAt: string
  updatedAt: string
}

export interface MasterCategoryFormData {
  name: string
  assetClassId: string
}

export async function ensureMasterCategoryIndexes() {
  const c = await col("property_master_categories")
  await c.createIndex({ name: 1, assetClassId: 1 }, { unique: true })
  await c.createIndex({ assetClassId: 1 })
}

export async function getMasterCategories(
  filters: { search?: string; assetClassId?: string },
  page = 1,
  limit = 50
) {
  const c = await col("property_master_categories")
  const query: any = {}

  if (filters.search && filters.search.length >= 1) {
    query.name = { $regex: filters.search, $options: "i" }
  }
  if (filters.assetClassId) query.assetClassId = filters.assetClassId

  const total = await c.countDocuments(query)
  const data = await c
    .find(query)
    .sort({ name: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray()

  const assetClassIds = [
    ...new Set(data.map((d) => d.assetClassId).filter(Boolean)),
  ]

  const acCol = await col("property_asset_classes")
  const acDocs = assetClassIds.length
    ? await acCol
        .find({ _id: { $in: assetClassIds.map((id) => new ObjectId(id)) } })
        .toArray()
    : []

  const acMap = Object.fromEntries(
    acDocs.map((d) => [d._id.toString(), d.name as string])
  )

  return {
    data: data.map((d) => ({
      ...d,
      _id: d._id.toString(),
      assetClassName: acMap[d.assetClassId] ?? "",
    })),
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  }
}

export async function getMasterCategoryById(id: string) {
  const c = await col("property_master_categories")
  const doc = await c.findOne({ _id: new ObjectId(id) })
  if (!doc) return null
  return { ...doc, _id: doc._id.toString() }
}

export async function createMasterCategory(
  data: MasterCategoryFormData
) {
  const c = await col("property_master_categories")
  const now = new Date().toISOString()

  const res = await c.insertOne({
    name: data.name.trim(),
    assetClassId: data.assetClassId,
    createdAt: now,
    updatedAt: now,
  })

  return {
    name: data.name.trim(),
    assetClassId: data.assetClassId,
    _id: res.insertedId.toString(),
    createdAt: now,
    updatedAt: now,
  }
}

export async function updateMasterCategory(
  id: string,
  data: MasterCategoryFormData
) {
  const c = await col("property_master_categories")
  const now = new Date().toISOString()

  await c.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        name: data.name.trim(),
        assetClassId: data.assetClassId,
        updatedAt: now,
      },
    }
  )

  return getMasterCategoryById(id)
}

export async function deleteMasterCategory(id: string) {
  const c = await col("property_master_categories")
  await c.deleteOne({ _id: new ObjectId(id) })
}

// ══════════════════════════════════════════════════════════════
//  PROPERTY SUB CATEGORY
// ══════════════════════════════════════════════════════════════
export interface SubCategoryDoc {
  _id?: string
  name: string
  masterCategoryId: string
  masterCategoryName?: string
  assetClassId?: string
  assetClassName?: string
  createdAt: string
  updatedAt: string
}

export interface SubCategoryFormData {
  name: string
  masterCategoryId: string
}

export async function ensureSubCategoryIndexes() {
  const c = await col("property_sub_categories")
  await c.createIndex({ name: 1, masterCategoryId: 1 }, { unique: true })
  await c.createIndex({ masterCategoryId: 1 })
}

export async function getSubCategories(
  filters: {
    search?: string
    masterCategoryId?: string
    assetClassId?: string
  },
  page = 1,
  limit = 50
) {
  const c = await col("property_sub_categories")
  const query: any = {}

  if (filters.search && filters.search.length >= 1) {
    query.name = { $regex: filters.search, $options: "i" }
  }
  if (filters.masterCategoryId) query.masterCategoryId = filters.masterCategoryId
  if (filters.assetClassId) query.assetClassId = filters.assetClassId

  const total = await c.countDocuments(query)
  const data = await c
    .find(query)
    .sort({ name: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .toArray()

  const mcIds = [
    ...new Set(data.map((d) => d.masterCategoryId).filter(Boolean)),
  ]

  const mcCol = await col("property_master_categories")
  const mcDocs = mcIds.length
    ? await mcCol
        .find({ _id: { $in: mcIds.map((id) => new ObjectId(id)) } })
        .toArray()
    : []

  const mcMap = Object.fromEntries(
    mcDocs.map((d) => [
      d._id.toString(),
      {
        name: d.name as string,
        assetClassId: d.assetClassId as string,
      },
    ])
  )

  const acIds = [
    ...new Set(mcDocs.map((d) => d.assetClassId).filter(Boolean)),
  ]

  const acCol = await col("property_asset_classes")
  const acDocs = acIds.length
    ? await acCol
        .find({ _id: { $in: acIds.map((id) => new ObjectId(id)) } })
        .toArray()
    : []

  const acMap = Object.fromEntries(
    acDocs.map((d) => [d._id.toString(), d.name as string])
  )

  return {
    data: data.map((d) => {
      const mc = mcMap[d.masterCategoryId] ?? {
        name: "",
        assetClassId: "",
      }

      return {
        ...d,
        _id: d._id.toString(),
        masterCategoryName: mc.name,
        assetClassId: mc.assetClassId,
        assetClassName: acMap[mc.assetClassId] ?? "",
      }
    }),
    pagination: {
      total,
      page,
      pages: Math.max(1, Math.ceil(total / limit)),
      limit,
    },
  }
}

export async function getSubCategoryById(id: string) {
  const c = await col("property_sub_categories")
  const doc = await c.findOne({ _id: new ObjectId(id) })
  if (!doc) return null
  return { ...doc, _id: doc._id.toString() }
}

export async function createSubCategory(
  data: SubCategoryFormData & { assetClassId?: string }
) {
  const c = await col("property_sub_categories")
  const now = new Date().toISOString()

  const res = await c.insertOne({
    name: data.name.trim(),
    masterCategoryId: data.masterCategoryId,
    assetClassId: data.assetClassId ?? "",
    createdAt: now,
    updatedAt: now,
  })

  return {
    name: data.name.trim(),
    masterCategoryId: data.masterCategoryId,
    assetClassId: data.assetClassId ?? "",
    _id: res.insertedId.toString(),
    createdAt: now,
    updatedAt: now,
  }
}

export async function updateSubCategory(
  id: string,
  data: SubCategoryFormData & { assetClassId?: string }
) {
  const c = await col("property_sub_categories")
  const now = new Date().toISOString()

  await c.updateOne(
    { _id: new ObjectId(id) },
    {
      $set: {
        name: data.name.trim(),
        masterCategoryId: data.masterCategoryId,
        assetClassId: data.assetClassId ?? "",
        updatedAt: now,
      },
    }
  )

  return getSubCategoryById(id)
}

export async function deleteSubCategory(id: string) {
  const c = await col("property_sub_categories")
  await c.deleteOne({ _id: new ObjectId(id) })
}