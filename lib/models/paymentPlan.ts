import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"

// ─── Interfaces ────────────────────────────────────────────────────────────────

export interface IInstallment {
  date: string          // ISO date string or label like "On Booking"
  constructionPct: number
  installmentPct: number
}

export interface IPaymentPlan {
  _id?: ObjectId
  projectId: string
  projectName: string
  planName: string
  installments: IInstallment[]
  totalPct: number      // derived: sum of installmentPct (stored for quick queries)
  createdAt?: Date
  updatedAt?: Date
}

// ─── Collection Helper ─────────────────────────────────────────────────────────

const COLLECTION = "paymentPlans"

async function getCollection() {
  const db = await getDatabase()
  return db.collection<IPaymentPlan>(COLLECTION)
}

// ─── Validation Helper ─────────────────────────────────────────────────────────

export function sumInstallments(installments: IInstallment[]): number {
  return installments.reduce((sum, i) => sum + (i.installmentPct ?? 0), 0)
}

// ─── CRUD ──────────────────────────────────────────────────────────────────────

export async function createPaymentPlan(data: Omit<IPaymentPlan, "_id" | "createdAt" | "updatedAt" | "totalPct">) {
  const col = await getCollection()
  const now = new Date()
  const totalPct = sumInstallments(data.installments)

  const result = await col.insertOne({
    ...data,
    totalPct,
    createdAt: now,
    updatedAt: now,
  })

  return { ...data, _id: result.insertedId, totalPct, createdAt: now, updatedAt: now }
}

export async function getPaymentPlans(projectId?: string) {
  const col = await getCollection()
  const filter = projectId ? { projectId } : {}
  return col.find(filter).sort({ createdAt: -1 }).toArray()
}

export async function getPaymentPlanById(id: string) {
  const col = await getCollection()
  return col.findOne({ _id: new ObjectId(id) })
}

export async function updatePaymentPlan(id: string, data: Partial<Omit<IPaymentPlan, "_id">>) {
  const col = await getCollection()
  const totalPct = data.installments ? sumInstallments(data.installments) : undefined

  return col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        ...data,
        ...(totalPct !== undefined ? { totalPct } : {}),
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  )
}

export async function deletePaymentPlan(id: string) {
  const col = await getCollection()
  return col.deleteOne({ _id: new ObjectId(id) })
}

export async function paymentPlanExists(projectId: string, planName: string, excludeId?: string) {
  const col = await getCollection()
  const filter: any = { projectId, planName }
  if (excludeId) filter._id = { $ne: new ObjectId(excludeId) }
  return col.findOne(filter)
}