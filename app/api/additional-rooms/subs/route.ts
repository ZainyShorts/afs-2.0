import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"

// ─── Collections ───────────────────────────────────────────

const MASTER_COLLECTION = "additional_room_masters"
const SUB_COLLECTION = "additional_room_subs"

async function getDb() {
  return getDatabase()
}

function isValidId(id: string) {
  return ObjectId.isValid(id)
}

// ─── GET /api/additional-rooms/subs ─────────────────────────
// Query params:
//   ?master=<masterId> (required)
//   ?search=<string>   (optional)

export async function GET(req: NextRequest) {
  try {
    const db = await getDb()

    const { searchParams } = new URL(req.url)
    
    // Change "master" to "masterId" to match your frontend call
    const masterId = searchParams.get("master")?.trim() 
    const search = searchParams.get("search")?.trim()

    if (!masterId) {
      return NextResponse.json(
        { message: "masterId query param is required." },
        { status: 400 }
      )
    }

    if (!isValidId(masterId)) {
      return NextResponse.json(
        { message: "Invalid master category ID." },
        { status: 400 }
      )
    }

    const masterObjectId = new ObjectId(masterId)

    // Verify master exists
    const masterExists = await db
      .collection(MASTER_COLLECTION)
      .findOne({ _id: masterObjectId })

    if (!masterExists) {
      return NextResponse.json(
        { message: "Master category not found." },
        { status: 404 }
      )
    }

    const filter: any = {
      masterCategory: masterObjectId,
    }

    if (search) {
      filter.name = { $regex: search, $options: "i" }
    }

    const subs = await db
      .collection(SUB_COLLECTION)
      .find(filter)
      .sort({ name: 1 })
      .toArray()

    // Returning with success flag so your frontend unwrap logic works perfectly
    return NextResponse.json({
      success: true,
      data: subs
    })
    
  } catch (err: any) {
    console.error("[GET /subs]", err)
    return NextResponse.json(
      { success: false, message: err.message || "Failed to fetch sub categories." },
      { status: 500 }
    )
  }
}

// ─── POST /api/additional-rooms/subs ───────────────────────
// Body: { name: string, masterCategory: string }

export async function POST(req: NextRequest) {
  try {
    const db = await getDb()

    const body = await req.json()
    const name = body.name?.trim()
    const masterCategory = body.masterCategory?.trim()

    // Validation
    if (!name) {
      return NextResponse.json(
        { message: "name is required." },
        { status: 400 }
      )
    }

    if (!masterCategory) {
      return NextResponse.json(
        { message: "masterCategory is required." },
        { status: 400 }
      )
    }

    if (!isValidId(masterCategory)) {
      return NextResponse.json(
        { message: "Invalid master category ID." },
        { status: 400 }
      )
    }

    const masterObjectId = new ObjectId(masterCategory)

    // Verify master exists
    const masterExists = await db
      .collection(MASTER_COLLECTION)
      .findOne({ _id: masterObjectId })

    if (!masterExists) {
      return NextResponse.json(
        {
          message:
            "Master category not found. Please select a valid master category.",
        },
        { status: 404 }
      )
    }

    const subCol = db.collection(SUB_COLLECTION)

    // Duplicate check within same master
    const existing = await subCol.findOne({
      name: { $regex: `^${name}$`, $options: "i" },
      masterCategory: masterObjectId,
    })

    if (existing) {
      return NextResponse.json(
        {
          message: `Sub category "${name}" already exists under this master.`,
        },
        { status: 409 }
      )
    }

    const now = new Date()

    const result = await subCol.insertOne({
      name,
      masterCategory: masterObjectId,
      createdAt: now,
      updatedAt: now,
    })

    return NextResponse.json(
      {
        _id: result.insertedId,
        name,
        masterCategory: masterObjectId,
        createdAt: now,
        updatedAt: now,
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error("[POST /subs]", err)

    if (err.code === 11000) {
      return NextResponse.json(
        {
          message:
            "This sub category already exists under this master.",
        },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { message: err.message || "Failed to create sub category." },
      { status: 500 }
    )
  }
}