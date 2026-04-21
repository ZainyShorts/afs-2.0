import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  updateCustomerSegment,
  deleteCustomerSegment,
  customerSegmentNameExists,
} from "@/lib/models/customerSegment"

// ── PATCH /api/customer-segments/[id] ───────────────────────────
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
    }

    const body = await req.json()
    const name = body?.name?.toString().trim()

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }

    const db = await getDatabase()

    const exists = await customerSegmentNameExists(db, name, id)
    if (exists) {
      return NextResponse.json(
        { message: "A customer segment with this name already exists." },
        { status: 409 }
      )
    }

    const updated = await updateCustomerSegment(db, id, name)
    if (!updated) {
      return NextResponse.json({ message: "Customer segment not found." }, { status: 404 })
    }

    // Propagate name change to embedded refs in downstream collections
    // (best-effort — not blocking the response)
    Promise.all([
      db.collection("customerMasterCategories").updateMany(
        { "segment._id": id },
        { $set: { "segment.name": name } }
      ),
      db.collection("customerSubCategories").updateMany(
        { "segment._id": id },
        { $set: { "segment.name": name } }
      ),
      db.collection("customerRoles").updateMany(
        { "segment._id": id },
        { $set: { "segment.name": name } }
      ),
    ]).catch(e => console.error("[customer-segments PATCH cascade]", e))

    return NextResponse.json(updated, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-segments PATCH]", error)
    return NextResponse.json(
      { message: "Failed to update customer segment." },
      { status: 500 }
    )
  }
}

// ── DELETE /api/customer-segments/[id] ──────────────────────────
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
    }

    const db = await getDatabase()

    // Block if any master categories reference this segment
    const usageCount = await db
      .collection("customerMasterCategories")
      .countDocuments({ "segment._id": id })

    if (usageCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete — this segment has ${usageCount} master ${
            usageCount === 1 ? "category" : "categories"
          } linked to it.`,
        },
        { status: 409 }
      )
    }

    const deleted = await deleteCustomerSegment(db, id)
    if (!deleted) {
      return NextResponse.json({ message: "Customer segment not found." }, { status: 404 })
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-segments DELETE]", error)
    return NextResponse.json(
      { message: "Failed to delete customer segment." },
      { status: 500 }
    )
  }
}