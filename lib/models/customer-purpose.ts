import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"

const col = async (name: string) => {
  const db = await getDatabase()
  return db.collection(name)
}

// ══════════════════════════════════════════════════════════════
//  INVESTOR TYPE
// ══════════════════════════════════════════════════════════════
export interface InvestorTypeDoc {
  _id?: string
  name: string
  createdAt: string
  updatedAt: string
}

export async function ensureInvestorTypeIndexes() {
  const c = await col("investor_types")
  await c.createIndex({ name: 1 }, { unique: true })
}

export async function getInvestorTypes(search?: string, page = 1, limit = 50) {
  const c = await col("investor_types")
  const query: any = {}
  if (search && search.length >= 1) query.name = { $regex: search, $options: "i" }

  const total = await c.countDocuments(query)
  const data  = await c.find(query).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).toArray()

  return {
    data: data.map((d) => ({ ...d, _id: d._id.toString() })),
    pagination: { total, page, pages: Math.max(1, Math.ceil(total / limit)), limit },
  }
}

export async function getAllInvestorTypes() {
  const c    = await col("investor_types")
  const data = await c.find({}).sort({ name: 1 }).toArray()
  return data.map((d) => ({ ...d, _id: d._id.toString() }))
}

export async function getInvestorTypeById(id: string) {
  const c   = await col("investor_types")
  const doc = await c.findOne({ _id: new ObjectId(id) })
  if (!doc) return null
  return { ...doc, _id: doc._id.toString() }
}

export async function createInvestorType(name: string) {
  const c   = await col("investor_types")
  const now = new Date().toISOString()
  const res = await c.insertOne({ name: name.trim(), createdAt: now, updatedAt: now })
  return { _id: res.insertedId.toString(), name: name.trim(), createdAt: now, updatedAt: now }
}

export async function updateInvestorType(id: string, name: string) {
  const c   = await col("investor_types")
  const now = new Date().toISOString()
  await c.updateOne({ _id: new ObjectId(id) }, { $set: { name: name.trim(), updatedAt: now } })
  return getInvestorTypeById(id)
}

export async function deleteInvestorType(id: string) {
  const c = await col("investor_types")

  const result = await c.deleteOne({
    _id: new ObjectId(id),
  })

  return result // ✅ IMPORTANT
}

// ══════════════════════════════════════════════════════════════
//  CUSTOMER PURPOSE
// ══════════════════════════════════════════════════════════════
export interface CustomerPurposeDoc {
  _id?: string
  name: string
  investorTypeId: string
  investorTypeName?: string
  createdAt: string
  updatedAt: string
}

export async function ensureCustomerPurposeIndexes() {
  const c = await col("customer_purposes")
  await c.createIndex({ name: 1, investorTypeId: 1 }, { unique: true })
  await c.createIndex({ investorTypeId: 1 })
}

export async function getCustomerPurposes(
  filters: { search?: string; investorTypeId?: string },
  page = 1,
  limit = 50
) {
  const c     = await col("customer_purposes")
  const query: any = {}
  if (filters.search && filters.search.length >= 1) query.name = { $regex: filters.search, $options: "i" }
  if (filters.investorTypeId) query.investorTypeId = filters.investorTypeId

  const total = await c.countDocuments(query)
  const data  = await c.find(query).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).toArray()

  const itIds  = [...new Set(data.map((d) => d.investorTypeId).filter(Boolean))]
  const itCol  = await col("investor_types")
  const itDocs = itIds.length
    ? await itCol.find({ _id: { $in: itIds.map((id) => new ObjectId(id)) } }).toArray()
    : []
  const itMap  = Object.fromEntries(itDocs.map((d) => [d._id.toString(), d.name as string]))

  return {
    data: data.map((d) => ({
      ...d,
      _id: d._id.toString(),
      investorTypeName: itMap[d.investorTypeId] ?? "",
    })),
    pagination: { total, page, pages: Math.max(1, Math.ceil(total / limit)), limit },
  }
}

export async function getAllCustomerPurposesByInvestorType(investorTypeId: string) {
  const c    = await col("customer_purposes")
  const data = await c.find({ investorTypeId }).sort({ name: 1 }).toArray()
  return data.map((d) => ({ ...d, _id: d._id.toString() }))
}

export async function getCustomerPurposeById(id: string) {
  const c   = await col("customer_purposes")
  const doc = await c.findOne({ _id: new ObjectId(id) })
  if (!doc) return null
  return { ...doc, _id: doc._id.toString() }
}

export async function createCustomerPurpose(data: { name: string; investorTypeId: string }) {
  const c   = await col("customer_purposes")
  const now = new Date().toISOString()
  const res = await c.insertOne({ name: data.name.trim(), investorTypeId: data.investorTypeId, createdAt: now, updatedAt: now })
  return { _id: res.insertedId.toString(), name: data.name.trim(), investorTypeId: data.investorTypeId, createdAt: now, updatedAt: now }
}

export async function updateCustomerPurpose(id: string, data: { name: string; investorTypeId: string }) {
  const c   = await col("customer_purposes")
  const now = new Date().toISOString()
  await c.updateOne({ _id: new ObjectId(id) }, { $set: { name: data.name.trim(), investorTypeId: data.investorTypeId, updatedAt: now } })
  return getCustomerPurposeById(id)
}

// deleteCustomerPurpose.ts
export async function deleteCustomerPurpose(id: string) {
  const db = await getDatabase()

  return db
    .collection("customer_purposes")
    .deleteOne({ _id: new ObjectId(id) })
}

// ══════════════════════════════════════════════════════════════
//  CUSTOMER SUB PURPOSE
// ══════════════════════════════════════════════════════════════
export interface CustomerSubPurposeDoc {
  _id?: string
  name: string
  customerPurposeId: string
  customerPurposeName?: string
  investorTypeId?: string
  investorTypeName?: string
  createdAt: string
  updatedAt: string
}

export async function ensureCustomerSubPurposeIndexes() {
  const c = await col("customer_sub_purposes")
  await c.createIndex({ name: 1, customerPurposeId: 1 }, { unique: true })
  await c.createIndex({ customerPurposeId: 1 })
}

export async function getCustomerSubPurposes(
  filters: { search?: string; customerPurposeId?: string; investorTypeId?: string },
  page = 1,
  limit = 50
) {
  const c     = await col("customer_sub_purposes")
  const query: any = {}
  if (filters.search && filters.search.length >= 1) query.name = { $regex: filters.search, $options: "i" }
  if (filters.customerPurposeId) query.customerPurposeId = filters.customerPurposeId
  if (filters.investorTypeId)    query.investorTypeId    = filters.investorTypeId

  const total = await c.countDocuments(query)
  const data  = await c.find(query).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).toArray()

  const cpIds  = [...new Set(data.map((d) => d.customerPurposeId).filter(Boolean))]
  const cpCol  = await col("customer_purposes")
  const cpDocs = cpIds.length
    ? await cpCol.find({ _id: { $in: cpIds.map((id) => new ObjectId(id)) } }).toArray()
    : []
  const cpMap  = Object.fromEntries(cpDocs.map((d) => [d._id.toString(), { name: d.name as string, investorTypeId: d.investorTypeId as string }]))

  const itIds  = [...new Set(cpDocs.map((d) => d.investorTypeId).filter(Boolean))]
  const itCol  = await col("investor_types")
  const itDocs = itIds.length
    ? await itCol.find({ _id: { $in: itIds.map((id) => new ObjectId(id)) } }).toArray()
    : []
  const itMap  = Object.fromEntries(itDocs.map((d) => [d._id.toString(), d.name as string]))

  return {
    data: data.map((d) => {
      const cp = cpMap[d.customerPurposeId] ?? { name: "", investorTypeId: "" }
      return {
        ...d,
        _id: d._id.toString(),
        customerPurposeName: cp.name,
        investorTypeId:      cp.investorTypeId,
        investorTypeName:    itMap[cp.investorTypeId] ?? "",
      }
    }),
    pagination: { total, page, pages: Math.max(1, Math.ceil(total / limit)), limit },
  }
}

export async function getCustomerSubPurposeById(id: string) {
  const c   = await col("customer_sub_purposes")
  const doc = await c.findOne({ _id: new ObjectId(id) })
  if (!doc) return null
  return { ...doc, _id: doc._id.toString() }
}

export async function createCustomerSubPurpose(data: { name: string; customerPurposeId: string; investorTypeId?: string }) {
  const c   = await col("customer_sub_purposes")
  const now = new Date().toISOString()
  const res = await c.insertOne({
    name:              data.name.trim(),
    customerPurposeId: data.customerPurposeId,
    investorTypeId:    data.investorTypeId ?? "",
    createdAt: now, updatedAt: now,
  })
  return { _id: res.insertedId.toString(), name: data.name.trim(), customerPurposeId: data.customerPurposeId, investorTypeId: data.investorTypeId ?? "", createdAt: now, updatedAt: now }
}

export async function updateCustomerSubPurpose(id: string, data: { name: string; customerPurposeId: string; investorTypeId?: string }) {
  const c   = await col("customer_sub_purposes")
  const now = new Date().toISOString()
  await c.updateOne(
    { _id: new ObjectId(id) },
    { $set: { name: data.name.trim(), customerPurposeId: data.customerPurposeId, investorTypeId: data.investorTypeId ?? "", updatedAt: now } }
  )
  return getCustomerSubPurposeById(id)
}

export async function deleteCustomerSubPurpose(id: string) {
  const c = await col("customer_sub_purposes")

  const result = await c.deleteOne({
    _id: new ObjectId(id),
  })

  return result // ✅ IMPORTANT FIX
}