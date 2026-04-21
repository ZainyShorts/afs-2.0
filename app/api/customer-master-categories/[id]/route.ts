import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  updateCustomerMasterCategory,
  deleteCustomerMasterCategory,
  getCustomerMasterCategoryCollection,
} from "@/lib/models/customerMaster"

// ── PATCH /api/customer-master-categories/[id] ───────────────────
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

    const db  = await getDatabase()
    const col = getCustomerMasterCategoryCollection(db)

    // Fetch current doc to get segmentId for duplicate check
    const current = await col.findOne({ _id: new ObjectId(id) })
    if (!current) {
      return NextResponse.json(
        { message: "Customer master category not found." },
        { status: 404 }
      )
    }

    // Duplicate check within the same segment, excluding self
    const duplicate = await col.findOne({
      "segment._id": current.segment._id,
      name:          { $regex: `^${escapeRegex(name)}$`, $options: "i" },
      _id:           { $ne: new ObjectId(id) },
    })
    if (duplicate) {
      return NextResponse.json(
        { message: "A master category with this name already exists in this segment." },
        { status: 409 }
      )
    }

    const updated = await updateCustomerMasterCategory(db, id, name)

    // Cascade name update to sub categories and roles
    Promise.all([
      db.collection("customerSubCategories").updateMany(
        { "masterCategory._id": id },
        { $set: { "masterCategory.name": name } }
      ),
      db.collection("customerRoles").updateMany(
        { "masterCategory._id": id },
        { $set: { "masterCategory.name": name } }
      ),
    ]).catch(e => console.error("[customer-master-categories PATCH cascade]", e))

    return NextResponse.json(updated, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-master-categories PATCH]", error)
    return NextResponse.json(
      { message: "Failed to update customer master category." },
      { status: 500 }
    )
  }
}

// ── DELETE /api/customer-master-categories/[id] ──────────────────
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

    // Block if sub categories reference this master
    const subCount = await db
      .collection("customerSubCategories")
      .countDocuments({ "masterCategory._id": id })

    if (subCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete — this master category has ${subCount} sub ${
            subCount === 1 ? "category" : "categories"
          } linked to it.`,
        },
        { status: 409 }
      )
    }

    // Also check contacts
    const contactCount = await db.collection("contacts").countDocuments({
      "customerMasterCategory._id": id,
      status: { $ne: "deleted" },
    })
    if (contactCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete — this category is attached to ${contactCount} ${
            contactCount === 1 ? "contact" : "contacts"
          }.`,
        },
        { status: 409 }
      )
    }

    const deleted = await deleteCustomerMasterCategory(db, id)
    if (!deleted) {
      return NextResponse.json(
        { message: "Customer master category not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-master-categories DELETE]", error)
    return NextResponse.json(
      { message: "Failed to delete customer master category." },
      { status: 500 }
    )
  }
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}