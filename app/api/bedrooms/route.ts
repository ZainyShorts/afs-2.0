import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import { ObjectId } from "mongodb"

// ─── Collection ────────────────────────────────────────────

const COLLECTION = "bedrooms"

async function getCollection() {
  const db = await getDatabase()
  return db.collection(COLLECTION)
}

// ─── GET /api/bedrooms ─────────────────────────────────────
// Query:
//   ?search=<string>

export async function GET(req: NextRequest) {
  try {
    const col = await getCollection()

    const { searchParams } = new URL(req.url)
    const search = searchParams.get("search")?.trim()

    const filter: any = {}

    if (search) {
      const asNum = Number(search)

      filter.$or = [
        { label: { $regex: search, $options: "i" } },
        ...(isNaN(asNum) ? [] : [{ count: asNum }]),
      ]
    }

    const bedrooms = await col
      .find(filter)
      .sort({ count: 1 })
      .toArray()

    return NextResponse.json(bedrooms)
  } catch (err: any) {
    console.error("[GET /bedrooms]", err)
    return NextResponse.json(
      { message: err.message || "Failed to fetch bedrooms." },
      { status: 500 }
    )
  }
}

// ─── POST /api/bedrooms ─────────────────────────────────────
// Body: { label: string, count?: number }

export async function POST(req: NextRequest) {
  try {
    const col = await getCollection()

    const body = await req.json()

    const label = body.label?.toString().trim()
    if (!label) {
      return NextResponse.json(
        { message: "label is required." },
        { status: 400 }
      )
    }

    // Optional count → default 0
    const rawCount = body.count
    let count = 0

    if (rawCount !== undefined && rawCount !== null && rawCount !== "") {
      const parsed = Number(rawCount)

      if (isNaN(parsed) || parsed < 0) {
        return NextResponse.json(
          { message: "count must be a non-negative number." },
          { status: 400 }
        )
      }

      count = Math.floor(parsed)
    }

    // Duplicate check
    const existing = await col.findOne({ count, label })

    if (existing) {
      return NextResponse.json(
        {
          message: `A bedroom type with count ${count} and label "${label}" already exists.`,
        },
        { status: 409 }
      )
    }

    const now = new Date()

    const result = await col.insertOne({
      count,
      label,
      createdAt: now,
      updatedAt: now,
    })

    return NextResponse.json(
      {
        _id: result.insertedId,
        count,
        label,
        createdAt: now,
        updatedAt: now,
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error("[POST /bedrooms]", err)

    if (err.code === 11000) {
      return NextResponse.json(
        { message: "This bedroom type already exists." },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { message: err.message || "Failed to create bedroom." },
      { status: 500 }
    )
  }
}