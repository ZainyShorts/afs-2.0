import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"

// ─── Collections ───────────────────────────────────────────

const SUB_COLLECTION = "additional_room_subs"

async function getDb() {
  return getDatabase()
}

function isValidId(id: string) {
  return ObjectId.isValid(id)
}

function badId() {
  return NextResponse.json(
    { message: "Invalid sub category ID." },
    { status: 400 }
  )
}

// ─── GET ───────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params   // ✅ FIX

  if (!isValidId(id)) return badId()

  try {
    const db = await getDb()

    const sub = await db.collection(SUB_COLLECTION).findOne({
      _id: new ObjectId(id),
    })

    if (!sub) {
      return NextResponse.json(
        { message: "Sub category not found." },
        { status: 404 }
      )
    }

    const master = await db
      .collection("additional_room_masters")
      .findOne(
        { _id: sub.masterCategory },
        { projection: { name: 1 } }
      )

    const result = {
      ...sub,
      masterCategory: master
        ? { _id: master._id, name: master.name }
        : null,
    }

    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[GET subs/:id]", err)
    return NextResponse.json(
      { message: err.message || "Failed to fetch sub category." },
      { status: 500 }
    )
  }
}

// ─── PATCH ─────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params   // ✅ FIX

  if (!isValidId(id)) return badId()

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

    const subCol = db.collection(SUB_COLLECTION)
    const masterCol = db.collection("additional_room_masters")

    const subId = new ObjectId(id)

    const current = await subCol.findOne({ _id: subId })

    if (!current) {
      return NextResponse.json(
        { message: "Sub category not found." },
        { status: 404 }
      )
    }

    const masterExists = await masterCol.findOne({
      _id: current.masterCategory,
    })

    if (!masterExists) {
      return NextResponse.json(
        { message: "Master category not found." },
        { status: 404 }
      )
    }

    const duplicate = await subCol.findOne({
      _id: { $ne: subId },
      name: { $regex: `^${name}$`, $options: "i" },
      masterCategory: current.masterCategory,
    })

    if (duplicate) {
      return NextResponse.json(
        {
          message: `Sub category "${name}" already exists under this master.`,
        },
        { status: 409 }
      )
    }

    const result = await subCol.findOneAndUpdate(
      { _id: subId },
      {
        $set: {
          name,
          updatedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    )

    return NextResponse.json(result)
  } catch (err: any) {
    console.error("[PATCH subs/:id]", err)

    return NextResponse.json(
      { message: err.message || "Failed to update sub category." },
      { status: 500 }
    )
  }
}

// ─── DELETE ─────────────────────────────────────────────────

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params   // ✅ FIX

  if (!isValidId(id)) return badId()

  try {
    const db = await getDb()

    const subId = new ObjectId(id)

    const result = await db
      .collection(SUB_COLLECTION)
      .findOneAndDelete({ _id: subId })

    if (!result) {
      return NextResponse.json(
        { message: "Sub category not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({
      message: "Sub category deleted successfully.",
    })
  } catch (err: any) {
    console.error("[DELETE subs/:id]", err)

    return NextResponse.json(
      { message: err.message || "Failed to delete sub category." },
      { status: 500 }
    )
  }
}