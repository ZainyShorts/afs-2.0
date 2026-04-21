import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import { findLeadById, updateLead, deleteLead, Lead } from "@/lib/models/lead"

interface Params {
  params: Promise<{ id: string }>
}

// ── GET /api/leads/[id] ───────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
    }

    const db = await getDatabase()
    const doc = await findLeadById(db, id)

    if (!doc) {
      return NextResponse.json({ message: "Lead not found." }, { status: 404 })
    }

    return NextResponse.json(doc, { status: 200 })
  } catch (err) {
    console.error("[leads GET/:id]", err)
    return NextResponse.json({ message: "Failed to fetch lead." }, { status: 500 })
  }
}

// ── PATCH /api/leads/[id] ─────────────────────────────────────────
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
    }

    const db = await getDatabase()
    const body = await req.json()

    const patch: Partial<Omit<Lead, "_id" | "createdAt">> = {}

    if (body.leadDate) patch.leadDate = new Date(body.leadDate)

    if (body.leadDueDate) patch.leadDueDate = new Date(body.leadDueDate)
    if (body.leadDueDate === null) patch.leadDueDate = null

    if (body.marketingMethodId && ObjectId.isValid(body.marketingMethodId)) {
      patch.marketingMethodId = new ObjectId(body.marketingMethodId)
    }

    if (body.marketingSourceId && ObjectId.isValid(body.marketingSourceId)) {
      patch.marketingSourceId = new ObjectId(body.marketingSourceId)
    }

    if (body.assignedTo && ObjectId.isValid(body.assignedTo)) {
      patch.assignedTo = new ObjectId(body.assignedTo)
    }

    if (body.leadStatusId && ObjectId.isValid(body.leadStatusId)) {
      patch.leadStatusId = new ObjectId(body.leadStatusId)
    }

    if ("internalRemarks" in body)
      patch.internalRemarks = body.internalRemarks?.trim() || undefined

    if ("customerName" in body)
      patch.customerName = body.customerName?.trim() || undefined

    if ("customerTel" in body)
      patch.customerTel = body.customerTel?.trim() || undefined

    if ("customerMob" in body)
      patch.customerMob = body.customerMob?.trim() || undefined

    if ("customerEmail" in body)
      patch.customerEmail = body.customerEmail?.trim() || undefined

    if ("customerSegment" in body)
      patch.customerSegment = body.customerSegment?.trim() || undefined

    if ("customerMasterCategory" in body)
      patch.customerMasterCategory = body.customerMasterCategory?.trim() || undefined

    if ("customerSubCategory" in body)
      patch.customerSubCategory = body.customerSubCategory?.trim() || undefined

    if ("paymentMethod" in body)
      patch.paymentMethod = body.paymentMethod?.trim() || undefined

    if ("budgetFrom" in body)
      patch.budgetFrom = body.budgetFrom != null ? Number(body.budgetFrom) : null

    if ("budgetTo" in body)
      patch.budgetTo = body.budgetTo != null ? Number(body.budgetTo) : null

    if ("propertyAssetClass" in body)
      patch.propertyAssetClass = body.propertyAssetClass?.trim() || undefined

    if ("propertyMasterCategory" in body)
      patch.propertyMasterCategory = body.propertyMasterCategory?.trim() || undefined

    if ("propertySubCategory" in body)
      patch.propertySubCategory = body.propertySubCategory?.trim() || undefined

    if ("masterLocation" in body)
      patch.masterLocation = body.masterLocation?.trim() || undefined

    if ("project" in body)
      patch.project = body.project?.trim() || undefined

    if ("noOfBedroom" in body)
      patch.noOfBedroom = body.noOfBedroom?.trim() || undefined

    if ("requirementDetails" in body)
      patch.requirementDetails = body.requirementDetails?.trim() || undefined

    if (body.customerId && ObjectId.isValid(body.customerId)) {
      patch.customerId = new ObjectId(body.customerId)
    } else if (body.customerId === null) {
      patch.customerId = null
    }

    const updated = await updateLead(db, id, patch)

    if (!updated) {
      return NextResponse.json({ message: "Lead not found." }, { status: 404 })
    }

    return NextResponse.json(updated, { status: 200 })
  } catch (err) {
    console.error("[leads PATCH]", err)
    return NextResponse.json({ message: "Failed to update lead." }, { status: 500 })
  }
}

// ── DELETE /api/leads/[id] ────────────────────────────────────────
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
    }

    const db = await getDatabase()
    const deleted = await deleteLead(db, id)

    if (!deleted) {
      return NextResponse.json({ message: "Lead not found." }, { status: 404 })
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (err) {
    console.error("[leads DELETE]", err)
    return NextResponse.json({ message: "Failed to delete lead." }, { status: 500 })
  }
}