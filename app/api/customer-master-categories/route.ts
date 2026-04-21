import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllCustomerMasterCategories,
  createCustomerMasterCategory,
  customerMasterCategoryNameExists,
  ensureCustomerMasterCategoryIndexes,
} from "@/lib/models/customerMaster"

// ── GET /api/customer-master-categories?parentId=segId&search=xyz ─
export async function GET(req: NextRequest) {
  try {
    const db        = await getDatabase()
    const search    = req.nextUrl.searchParams.get("search")?.trim()
    const segmentId = req.nextUrl.searchParams.get("parentId")?.trim()

    const data = await findAllCustomerMasterCategories(
      db,
      search    || undefined,
      segmentId || undefined
    )

    return NextResponse.json(data, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-master-categories GET]", error)
    return NextResponse.json(
      { message: "Failed to fetch customer master categories." },
      { status: 500 }
    )
  }
}

// ── POST /api/customer-master-categories ─────────────────────────
export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()

    const name        = body?.name?.toString().trim()
    const segmentId   = body?.segmentId?.toString().trim()
    const segmentName = body?.segmentName?.toString().trim()

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }
    if (!segmentId || !segmentName) {
      return NextResponse.json(
        { message: "A Customer Segment must be selected." },
        { status: 400 }
      )
    }

    await ensureCustomerMasterCategoryIndexes(db)

    const exists = await customerMasterCategoryNameExists(db, name, segmentId)
    if (exists) {
      return NextResponse.json(
        { message: "A master category with this name already exists in this segment." },
        { status: 409 }
      )
    }

    const created = await createCustomerMasterCategory(db, name, {
      _id:  segmentId,
      name: segmentName,
    })
    return NextResponse.json(created, { status: 201 })
  } catch (error: unknown) {
    console.error("[customer-master-categories POST]", error)
    return NextResponse.json(
      { message: "Failed to create customer master category." },
      { status: 500 }
    )
  }
}