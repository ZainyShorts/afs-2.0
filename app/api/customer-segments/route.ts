import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllCustomerSegments,
  createCustomerSegment,
  customerSegmentNameExists,
  ensureCustomerSegmentIndexes,
} from "@/lib/models/customerSegment"

// ── GET /api/customer-segments?search=xyz ────────────────────────
export async function GET(req: NextRequest) {
  try {
    const db     = await getDatabase()
    const search = req.nextUrl.searchParams.get("search")?.trim()

    const data = await findAllCustomerSegments(db, search || undefined)

    return NextResponse.json(data, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-segments GET]", error)
    return NextResponse.json(
      { message: "Failed to fetch customer segments." },
      { status: 500 }
    )
  }
}

// ── POST /api/customer-segments ──────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()
    const name = body?.name?.toString().trim()

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }

    await ensureCustomerSegmentIndexes(db)

    const exists = await customerSegmentNameExists(db, name)
    if (exists) {
      return NextResponse.json(
        { message: "A customer segment with this name already exists." },
        { status: 409 }
      )
    }

    const created = await createCustomerSegment(db, name)
    return NextResponse.json(created, { status: 201 })
  } catch (error: unknown) {
    console.error("[customer-segments POST]", error)
    return NextResponse.json(
      { message: "Failed to create customer segment." },
      { status: 500 }
    )
  }
}