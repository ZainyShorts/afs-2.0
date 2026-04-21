import { ObjectId, Db, Collection } from "mongodb"

// ─── Types ────────────────────────────────────────────────────────
export interface Lead {
  _id: ObjectId

  // Lead Details
  leadDate:          Date
  leadDueDate?:      Date | null
  marketingMethodId: ObjectId
  marketingSourceId: ObjectId
  assignedTo:        ObjectId        // ref: users
  leadStatusId:      ObjectId
  internalRemarks?:  string

  // Customer (snapshot from contacts collection)
  customerId?:              ObjectId | null
  customerName?:            string
  customerTel?:             string
  customerMob?:             string
  customerEmail?:           string
  customerSegment?:         string
  customerMasterCategory?:  string
  customerSubCategory?:     string

  // Customer Budget
  paymentMethod?: string
  budgetFrom?:    number | null
  budgetTo?:      number | null

  // Property Segment
  propertyAssetClass?:      string
  propertyMasterCategory?:  string
  propertySubCategory?:     string

  // Client Requirement
  masterLocation?:    string
  project?:           string
  noOfBedroom?:       string
  requirementDetails?: string

  createdAt: Date
  updatedAt: Date
}

// Populated version returned to the client
export interface LeadPopulated extends Omit<Lead,
  "marketingMethodId" | "marketingSourceId" | "assignedTo" | "leadStatusId"
> {
  marketingMethod?: { _id: ObjectId; name: string } | null
  marketingSource?: { _id: ObjectId; name: string } | null
  assignedToUser?:  { _id: ObjectId; firstName: string; lastName: string; email?: string } | null
  leadStatus?:      { _id: ObjectId; name: string } | null
}

export interface LeadQueryFilters {
  search?:            string
  leadStatusId?:      string
  marketingMethodId?: string
  marketingSourceId?: string
  assignedTo?:        string
  dateFrom?:          string
  dateTo?:            string
}

// ─── Collection ───────────────────────────────────────────────────
export function getLeadCollection(db: Db): Collection<Lead> {
  return db.collection<Lead>("leads")
}

// ─── Indexes ──────────────────────────────────────────────────────
export async function ensureLeadIndexes(db: Db) {
  const col = getLeadCollection(db)
  await Promise.all([
    col.createIndex({ leadStatusId:      1 }),
    col.createIndex({ marketingMethodId: 1 }),
    col.createIndex({ marketingSourceId: 1 }),
    col.createIndex({ assignedTo:        1 }),
    col.createIndex({ customerId:        1 }),
    col.createIndex({ leadDate:         -1 }),
    col.createIndex({ createdAt:        -1 }),
    col.createIndex({ customerName: "text", customerEmail: "text", internalRemarks: "text" }),
    // Compound for common filter combos
    col.createIndex({ leadStatusId: 1, leadDate: -1 }),
    col.createIndex({ assignedTo: 1, leadDate: -1 }),
  ])
}

// ─── Helpers ──────────────────────────────────────────────────────
function buildMatchStage(filters: LeadQueryFilters): Record<string, unknown> {
  const match: Record<string, unknown> = {}

  if (filters.search) {
    match.$or = [
      { customerName:    { $regex: filters.search, $options: "i" } },
      { customerEmail:   { $regex: filters.search, $options: "i" } },
      { customerMob:     { $regex: filters.search, $options: "i" } },
      { internalRemarks: { $regex: filters.search, $options: "i" } },
    ]
  }
  if (filters.leadStatusId)      match.leadStatusId      = new ObjectId(filters.leadStatusId)
  if (filters.marketingMethodId) match.marketingMethodId = new ObjectId(filters.marketingMethodId)
  if (filters.marketingSourceId) match.marketingSourceId = new ObjectId(filters.marketingSourceId)
  if (filters.assignedTo)        match.assignedTo        = new ObjectId(filters.assignedTo)

  if (filters.dateFrom || filters.dateTo) {
    const dateFilter: Record<string, Date> = {}
    if (filters.dateFrom) dateFilter.$gte = new Date(filters.dateFrom)
    if (filters.dateTo)   dateFilter.$lte = new Date(filters.dateTo)
    match.leadDate = dateFilter
  }

  return match
}

const LOOKUP_STAGES = [
  { $lookup: { from: "marketingMethods", localField: "marketingMethodId", foreignField: "_id", as: "_mm" } },
  { $lookup: { from: "marketingSources", localField: "marketingSourceId", foreignField: "_id", as: "_ms" } },
  { $lookup: { from: "users",            localField: "assignedTo",        foreignField: "_id", as: "_at" } },
  { $lookup: { from: "leadStatuses",     localField: "leadStatusId",      foreignField: "_id", as: "_ls" } },
  {
    $addFields: {
      marketingMethod: { $arrayElemAt: ["$_mm", 0] },
      marketingSource: { $arrayElemAt: ["$_ms", 0] },
      assignedToUser:  { $arrayElemAt: ["$_at", 0] },
      leadStatus:      { $arrayElemAt: ["$_ls", 0] },
    },
  },
  { $unset: ["_mm", "_ms", "_at", "_ls"] },
]

// ─── CRUD ─────────────────────────────────────────────────────────
export async function findLeads(
  db:      Db,
  filters: LeadQueryFilters,
  sort:    { field: string; order: 1 | -1 },
  page:    number,
  limit:   number
): Promise<{ data: LeadPopulated[]; total: number; page: number; pages: number; limit: number }> {
  const col   = getLeadCollection(db)
  const match = buildMatchStage(filters)

  const [countResult, data] = await Promise.all([
    col.countDocuments(match),
    col
      .aggregate<LeadPopulated>([
        { $match: match },
        { $sort: { [sort.field]: sort.order } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        ...LOOKUP_STAGES,
        {
          $project: {
            leadDate: 1, leadDueDate: 1, internalRemarks: 1,
            customerName: 1, customerTel: 1, customerMob: 1, customerEmail: 1,
            customerSegment: 1, customerMasterCategory: 1, customerSubCategory: 1,
            paymentMethod: 1, budgetFrom: 1, budgetTo: 1,
            propertyAssetClass: 1, propertyMasterCategory: 1, propertySubCategory: 1,
            masterLocation: 1, project: 1, noOfBedroom: 1, requirementDetails: 1,
            marketingMethod: { _id: 1, name: 1 },
            marketingSource: { _id: 1, name: 1 },
            assignedToUser:  { _id: 1, firstName: 1, lastName: 1, email: 1 },
            leadStatus:      { _id: 1, name: 1 },
            createdAt: 1, updatedAt: 1,
          },
        },
      ])
      .toArray(),
  ])

  return { data, total: countResult, page, pages: Math.ceil(countResult / limit), limit }
}

export async function findLeadById(db: Db, id: string): Promise<LeadPopulated | null> {
  const col = getLeadCollection(db)
  const [doc] = await col
    .aggregate<LeadPopulated>([
      { $match: { _id: new ObjectId(id) } },
      ...LOOKUP_STAGES,
    ])
    .toArray()
  return doc ?? null
}

export async function createLead(db: Db, payload: Omit<Lead, "_id" | "createdAt" | "updatedAt">): Promise<Lead> {
  const col = getLeadCollection(db)
  const now = new Date()
  const doc: Lead = { _id: new ObjectId(), ...payload, createdAt: now, updatedAt: now }
  await col.insertOne(doc)
  return doc
}

export async function updateLead(
  db:      Db,
  id:      string,
  payload: Partial<Omit<Lead, "_id" | "createdAt">>
): Promise<Lead | null> {
  const col    = getLeadCollection(db)
  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...payload, updatedAt: new Date() } },
    { returnDocument: "after" }
  )
  return result ?? null
}

export async function deleteLead(db: Db, id: string): Promise<boolean> {
  const col    = getLeadCollection(db)
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}

export async function countLeadsByStatusId(db: Db, leadStatusId: string): Promise<number> {
  const col = getLeadCollection(db)
  return col.countDocuments({ leadStatusId: new ObjectId(leadStatusId) })
}

export async function countLeadsByMarketingMethodId(db: Db, marketingMethodId: string): Promise<number> {
  const col = getLeadCollection(db)
  return col.countDocuments({ marketingMethodId: new ObjectId(marketingMethodId) })
}