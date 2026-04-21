import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  updateCustomerSubCategory,
  deleteCustomerSubCategory,
  getCustomerSubCategoryCollection,
} from "@/lib/models/customerSub"

// ── PATCH /api/customer-sub-categories/[id] ──────────────────────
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

    const db      = await getDatabase()
    const col     = getCustomerSubCategoryCollection(db)
    const current = await col.findOne({ _id: new ObjectId(id) })

    if (!current) {
      return NextResponse.json(
        { message: "Customer sub category not found." },
        { status: 404 }
      )
    }

    // Duplicate check within the same master category
    const duplicate = await col.findOne({
      "masterCategory._id": current.masterCategory._id,
      name:                 { $regex: `^${escapeRegex(name)}$`, $options: "i" },
      _id:                  { $ne: new ObjectId(id) },
    })
    if (duplicate) {
      return NextResponse.json(
        { message: "A sub category with this name already exists in this master category." },
        { status: 409 }
      )
    }

    const updated = await updateCustomerSubCategory(db, id, name)

    // Cascade name update to roles
    db.collection("customerRoles")
      .updateMany({ "subCategory._id": id }, { $set: { "subCategory.name": name } })
      .catch(e => console.error("[customer-sub-categories PATCH cascade]", e))

    return NextResponse.json(updated, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-sub-categories PATCH]", error)
    return NextResponse.json(
      { message: "Failed to update customer sub category." },
      { status: 500 }
    )
  }
}

// ── DELETE /api/customer-sub-categories/[id] ─────────────────────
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

    // Block if roles reference this sub category
    const roleCount = await db
      .collection("customerRoles")
      .countDocuments({ "subCategory._id": id })

    if (roleCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete — this sub category has ${roleCount} ${
            roleCount === 1 ? "role" : "roles"
          } linked to it.`,
        },
        { status: 409 }
      )
    }

    // Also check contacts
    const contactCount = await db.collection("contacts").countDocuments({
      "customerSubCategory._id": id,
      status: { $ne: "deleted" },
    })
    if (contactCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete — this sub category is attached to ${contactCount} ${
            contactCount === 1 ? "contact" : "contacts"
          }.`,
        },
        { status: 409 }
      )
    }

    const deleted = await deleteCustomerSubCategory(db, id)
    if (!deleted) {
      return NextResponse.json(
        { message: "Customer sub category not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-sub-categories DELETE]", error)
    return NextResponse.json(
      { message: "Failed to delete customer sub category." },
      { status: 500 }
    )
  }
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}