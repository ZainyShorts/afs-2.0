import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"

// ─── Collection Helpers ─────────────────────────────────────

const MASTER_COLLECTION = "additional_room_masters"
const SUB_COLLECTION = "additional_room_subs"

async function getDb() {
  return getDatabase()
}

// ─── Utils ──────────────────────────────────────────────────

function isValidId(id: string) {
  return ObjectId.isValid(id)
}

function badId() {
  return NextResponse.json(
    { message: "Invalid master category ID." },
    { status: 400 }
  )
}

// Escape regex to prevent issues like "." "*" etc.
function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

// ─── GET ─────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  if (!isValidId(id)) return badId()

  try {
    const db = await getDb()

    const master = await db.collection(MASTER_COLLECTION).findOne({
      _id: new ObjectId(id),
    })

    if (!master) {
      return NextResponse.json(
        { message: "Master category not found." },
        { status: 404 }
      )
    }

    return NextResponse.json(master)
  } catch (err: any) {
    console.error("[GET master/:id]", err)
    return NextResponse.json(
      { message: err.message || "Failed to fetch master category." },
      { status: 500 }
    )
  }
}

// ─── PATCH ───────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  if (!isValidId(id)) return badId()

  const objId = new ObjectId(id)

  try {
    const db = await getDb()
    const body = await req.json()
    const name = body.name?.trim()

    if (!name) {
      return NextResponse.json(
        { message: "name is required." },
        { status: 400 }
      )
    }

    const masterCol = db.collection(MASTER_COLLECTION)

    // ✅ Safe duplicate check (case-insensitive + escaped)
    const existing = await masterCol.findOne({
      _id: { $ne: objId },
      name: {
        $regex: `^${escapeRegex(name)}$`,
        $options: "i",
      },
    })

    if (existing) {
      return NextResponse.json(
        { message: `Master category "${name}" already exists.` },
        { status: 409 }
      )
    }

    const result = await masterCol.findOneAndUpdate(
      { _id: objId },
      {
        $set: {
          name,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    )

    const updatedDoc = result?.value ?? result

    if (!updatedDoc) {
      return NextResponse.json(
        { message: "Master category not found." },
        { status: 404 }
      )
    }

    return NextResponse.json(updatedDoc)
  } catch (err: any) {
    console.error("[PATCH master/:id]", err)
    return NextResponse.json(
      { message: err.message || "Internal Server Error" },
      { status: 500 }
    )
  }
}

// ─── DELETE ──────────────────────────────────────────────────

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  if (!isValidId(id)) return badId()

  try {
    const db = await getDb()

    const masterCol = db.collection(MASTER_COLLECTION)
    const subCol = db.collection(SUB_COLLECTION)

    const masterId = new ObjectId(id)

    const master = await masterCol.findOne({ _id: masterId })

    if (!master) {
      return NextResponse.json(
        { message: "Master category not found." },
        { status: 404 }
      )
    }

    // Cascade delete
    const deleteResult = await subCol.deleteMany({
      masterCategory: masterId,
    })

    await masterCol.deleteOne({ _id: masterId })

    return NextResponse.json({
      message: "Master category deleted.",
      cascadedSubs: deleteResult.deletedCount,
    })
  } catch (err: any) {
    console.error("[DELETE master/:id]", err)
    return NextResponse.json(
      { message: err.message || "Failed to delete master category." },
      { status: 500 }
    )
  }
}