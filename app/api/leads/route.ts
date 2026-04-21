import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import { findLeads, createLead, ensureLeadIndexes, Lead } from "@/lib/models/lead"

// ── GET /api/leads ────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const db = await getDatabase()
    const sp = req.nextUrl.searchParams

    const filters = {
      search:            sp.get("search")            ?? undefined,
      leadStatusId:      sp.get("leadStatusId")      ?? undefined,
      marketingMethodId: sp.get("marketingMethodId") ?? undefined,
      marketingSourceId: sp.get("marketingSourceId") ?? undefined,
      assignedTo:        sp.get("assignedTo")        ?? undefined,
      dateFrom:          sp.get("dateFrom")          ?? undefined,
      dateTo:            sp.get("dateTo")            ?? undefined,
    }

    // Strip undefined
    Object.keys(filters).forEach(
      (k) => (filters as Record<string, unknown>)[k] === undefined && delete (filters as Record<string, unknown>)[k]
    )

    const sortField = sp.get("sortBy")    ?? "createdAt"
    const sortOrder = sp.get("sortOrder") === "asc" ? (1 as const) : (-1 as const)
    const page      = Math.max(1,   Number(sp.get("page"))  || 1)
    const limit     = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

    const result = await findLeads(db, filters, { field: sortField, order: sortOrder }, page, limit)

    return NextResponse.json(
      { success: true, ...result },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (err) {
    console.error("[leads GET]", err)
    return NextResponse.json({ message: "Failed to fetch leads." }, { status: 500 })
  }
}

// ── POST /api/leads ───────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()

    // Required fields
    const requiredFields = ["leadDate", "marketingMethodId", "marketingSourceId", "assignedTo", "leadStatusId"]
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json({ message: `${field} is required.` }, { status: 400 })
      }
    }

    // Validate ObjectIds
    const objectIdFields = ["marketingMethodId", "marketingSourceId", "assignedTo", "leadStatusId"]
    for (const field of objectIdFields) {
      if (!ObjectId.isValid(body[field])) {
        return NextResponse.json({ message: `Invalid ${field}.` }, { status: 400 })
      }
    }

    await ensureLeadIndexes(db)

    const payload: Omit<Lead, "_id" | "createdAt" | "updatedAt"> = {
      leadDate:          new Date(body.leadDate),
      leadDueDate:       body.leadDueDate ? new Date(body.leadDueDate) : null,
      marketingMethodId: new ObjectId(body.marketingMethodId),
      marketingSourceId: new ObjectId(body.marketingSourceId),
      assignedTo:        new ObjectId(body.assignedTo),
      leadStatusId:      new ObjectId(body.leadStatusId),
      internalRemarks:   body.internalRemarks?.trim() || undefined,

      // Customer snapshot
      customerId:             body.customerId && ObjectId.isValid(body.customerId) ? new ObjectId(body.customerId) : null,
      customerName:           body.customerName?.trim()  || undefined,
      customerTel:            body.customerTel?.trim()   || undefined,
      customerMob:            body.customerMob?.trim()   || undefined,
      customerEmail:          body.customerEmail?.trim() || undefined,
      customerSegment:        body.customerSegment?.trim() || undefined,
      customerMasterCategory: body.customerMasterCategory?.trim() || undefined,
      customerSubCategory:    body.customerSubCategory?.trim()    || undefined,

      // Budget
      paymentMethod: body.paymentMethod?.trim() || undefined,
      budgetFrom:    body.budgetFrom != null ? Number(body.budgetFrom) : null,
      budgetTo:      body.budgetTo   != null ? Number(body.budgetTo)   : null,

      // Property
      propertyAssetClass:     body.propertyAssetClass?.trim()     || undefined,
      propertyMasterCategory: body.propertyMasterCategory?.trim() || undefined,
      propertySubCategory:    body.propertySubCategory?.trim()    || undefined,

      // Requirement
      masterLocation:     body.masterLocation?.trim()     || undefined,
      project:            body.project?.trim()            || undefined,
      noOfBedroom:        body.noOfBedroom?.trim()        || undefined,
      requirementDetails: body.requirementDetails?.trim() || undefined,
    }

    const created = await createLead(db, payload)
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error("[leads POST]", err)
    return NextResponse.json({ message: "Failed to create lead." }, { status: 500 })
  }
}