import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"

// ─── Collection Helper ─────────────────────────────────────

const COLLECTION = "bedrooms"

async function getCollection() {
  const db = await getDatabase()
  return db.collection(COLLECTION)
}

// ─── ID Validator ──────────────────────────────────────────

function isValidId(id: string) {
  return ObjectId.isValid(id)
}

function badId() {
  return NextResponse.json({ message: "Invalid bedroom ID." }, { status: 400 })
}

// ─── GET /api/bedrooms/[id] ────────────────────────────────

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  if (!isValidId(id)) return badId()

  try {
    const col = await getCollection()

    const bedroom = await col.findOne({
      _id: new ObjectId(id),
    })

    if (!bedroom) {
      return NextResponse.json(
        { message: "Bedroom not found." },
        { status: 404 }
      )
    }

    return NextResponse.json(bedroom)
  } catch (err: any) {
    console.error("[GET /api/bedrooms/:id]", err)
    return NextResponse.json(
      { message: err.message || "Failed to fetch bedroom." },
      { status: 500 }
    )
  }
}

// ─── PATCH /api/bedrooms/[id] ──────────────────────────────

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  if (!isValidId(id)) return badId()

  try {
    const col = await getCollection()
    const body = await req.json()

    const updates: any = {}

    if (body.count !== undefined) {
      const n = Number(body.count)
      if (isNaN(n) || n < 0) {
        return NextResponse.json(
          { message: "count must be a non-negative number." },
          { status: 400 }
        )
      }
      updates.count = n
    }

    if (body.label !== undefined) {
      if (!body.label.trim()) {
        return NextResponse.json(
          { message: "label cannot be empty." },
          { status: 400 }
        )
      }
      updates.label = body.label.trim()
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { message: "No valid fields to update." },
        { status: 400 }
      )
    }

    updates.updatedAt = new Date()

    const result = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: updates },
      { returnDocument: "after" }
    )

    if (!result) {
      return NextResponse.json(
        { message: "Bedroom not found." },
        { status: 404 }
      )
    }

    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[PATCH /api/bedrooms/:id]", err)

    if (err.code === 11000) {
      return NextResponse.json(
        { message: "This bedroom type already exists." },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { message: err.message || "Failed to update bedroom." },
      { status: 500 }
    )
  }
}

// ─── DELETE /api/bedrooms/[id] ─────────────────────────────

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  if (!isValidId(id)) return badId()

  try {
    const col = await getCollection()

    const result = await col.deleteOne({
  _id: new ObjectId(id),
})

if (result.deletedCount === 0) {
  return NextResponse.json(
    { message: "Bedroom not found." },
    { status: 404 }
  )
}


    return NextResponse.json({
      message: "Bedroom deleted successfully.",
    })
  } catch (err: any) {
    console.error("[DELETE /api/bedrooms/:id]", err)
    return NextResponse.json(
      { message: err.message || "Failed to delete bedroom." },
      { status: 500 }
    )
  }
}