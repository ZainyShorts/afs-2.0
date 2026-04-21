import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllCustomerSubCategories,
  createCustomerSubCategory,
  customerSubCategoryNameExists,
  ensureCustomerSubCategoryIndexes,
} from "@/lib/models/customerSub"

// ── GET /api/customer-sub-categories?parentId=masterCatId&search=xyz ──
export async function GET(req: NextRequest) {
  try {
    const db               = await getDatabase()
    const search           = req.nextUrl.searchParams.get("search")?.trim()
    const masterCategoryId = req.nextUrl.searchParams.get("parentId")?.trim()

    const data = await findAllCustomerSubCategories(
      db,
      search           || undefined,
      masterCategoryId || undefined
    )

    return NextResponse.json(data, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-sub-categories GET]", error)
    return NextResponse.json(
      { message: "Failed to fetch customer sub categories." },
      { status: 500 }
    )
  }
}

// ── POST /api/customer-sub-categories ────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()

    const name               = body?.name?.toString().trim()
    const segmentId          = body?.segmentId?.toString().trim()
    const segmentName        = body?.segmentName?.toString().trim()
    const masterCategoryId   = body?.masterCategoryId?.toString().trim()
    const masterCategoryName = body?.masterCategoryName?.toString().trim()

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }
    if (!segmentId || !segmentName) {
      return NextResponse.json(
        { message: "A Customer Segment must be selected." },
        { status: 400 }
      )
    }
    if (!masterCategoryId || !masterCategoryName) {
      return NextResponse.json(
        { message: "A Master Category must be selected." },
        { status: 400 }
      )
    }

    await ensureCustomerSubCategoryIndexes(db)

    const exists = await customerSubCategoryNameExists(db, name, masterCategoryId)
    if (exists) {
      return NextResponse.json(
        { message: "A sub category with this name already exists in this master category." },
        { status: 409 }
      )
    }

    const created = await createCustomerSubCategory(
      db,
      name,
      { _id: segmentId,        name: segmentName },
      { _id: masterCategoryId, name: masterCategoryName }
    )
    return NextResponse.json(created, { status: 201 })
  } catch (error: unknown) {
    console.error("[customer-sub-categories POST]", error)
    return NextResponse.json(
      { message: "Failed to create customer sub category." },
      { status: 500 }
    )
  }
}