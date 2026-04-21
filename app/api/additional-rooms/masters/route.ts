import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"

// ─── Collection Helper ─────────────────────────────────────

const COLLECTION = "additional_room_masters"

async function getCollection() {
  const db = await getDatabase()
  return db.collection(COLLECTION)
}

// ─── GET /api/additional-rooms/masters ─────────────────────
// Query params:
//   ?search=<string>

export async function GET(req: NextRequest) {
  try {
    const col = await getCollection()

    const { searchParams } = new URL(req.url)
    const search = searchParams.get("search")?.trim()

    const filter = search
      ? { name: { $regex: search, $options: "i" } }
      : {}

    const masters = await col
      .find(filter)
      .sort({ name: 1 })
      .toArray()

    return NextResponse.json(masters)
  } catch (err: any) {
    console.error("[GET /api/additional-rooms/masters]", err)
    return NextResponse.json(
      { message: err.message || "Failed to fetch master categories." },
      { status: 500 }
    )
  }
}

// ─── POST /api/additional-rooms/masters ───────────────────
// Body: { name: string }

export async function POST(req: NextRequest) {
  try {
    const col = await getCollection()

    const body = await req.json()
    const name = body.name?.trim()

    if (!name) {
      return NextResponse.json(
        { message: "name is required." },
        { status: 400 }
      )
    }

    const now = new Date()

    // Case-insensitive duplicate check (same logic as regex ^name$ i)
    const existing = await col.findOne({
      name: { $regex: `^${name}$`, $options: "i" },
    })

    if (existing) {
      return NextResponse.json(
        { message: `Master category "${name}" already exists.` },
        { status: 409 }
      )
    }

    const result = await col.insertOne({
      name,
      createdAt: now,
      updatedAt: now,
    })

    return NextResponse.json(
      {
        _id: result.insertedId,
        name,
        createdAt: now,
        updatedAt: now,
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error("[POST /api/additional-rooms/masters]", err)

    // fallback for unique index if you added it
    if (err.code === 11000) {
      return NextResponse.json(
        { message: "This master category already exists." },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { message: err.message || "Failed to create master category." },
      { status: 500 }
    )
  }
}