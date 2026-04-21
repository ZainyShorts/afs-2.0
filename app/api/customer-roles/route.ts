import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllCustomerRoles,
  createCustomerRole,
  customerRoleNameExists,
  ensureCustomerRoleIndexes,
} from "@/lib/models/customerRole"

// ── GET /api/customer-roles?parentId=subCatId&search=xyz ─────────
export async function GET(req: NextRequest) {
  try {
    const db            = await getDatabase()
    const search        = req.nextUrl.searchParams.get("search")?.trim()
    const subCategoryId = req.nextUrl.searchParams.get("parentId")?.trim()

    const data = await findAllCustomerRoles(
      db,
      search        || undefined,
      subCategoryId || undefined
    )

    return NextResponse.json(data, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-roles GET]", error)
    return NextResponse.json(
      { message: "Failed to fetch customer roles." },
      { status: 500 }
    )
  }
}

// ── POST /api/customer-roles ─────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()

    const name               = body?.name?.toString().trim()
    const segmentId          = body?.segmentId?.toString().trim()
    const segmentName        = body?.segmentName?.toString().trim()
    const masterCategoryId   = body?.masterCategoryId?.toString().trim()
    const masterCategoryName = body?.masterCategoryName?.toString().trim()
    const subCategoryId      = body?.subCategoryId?.toString().trim()
    const subCategoryName    = body?.subCategoryName?.toString().trim()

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
    if (!subCategoryId || !subCategoryName) {
      return NextResponse.json(
        { message: "A Sub Category must be selected." },
        { status: 400 }
      )
    }

    await ensureCustomerRoleIndexes(db)

    const exists = await customerRoleNameExists(db, name, subCategoryId)
    if (exists) {
      return NextResponse.json(
        { message: "A role with this name already exists in this sub category." },
        { status: 409 }
      )
    }

    const created = await createCustomerRole(
      db,
      name,
      { _id: segmentId,        name: segmentName },
      { _id: masterCategoryId, name: masterCategoryName },
      { _id: subCategoryId,    name: subCategoryName }
    )
    return NextResponse.json(created, { status: 201 })
  } catch (error: unknown) {
    console.error("[customer-roles POST]", error)
    return NextResponse.json(
      { message: "Failed to create customer role." },
      { status: 500 }
    )
  }
}