import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  updateCustomerRole,
  deleteCustomerRole,
  getCustomerRoleCollection,
} from "@/lib/models/customerRole"

// ── PATCH /api/customer-roles/[id] ───────────────────────────────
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
    const col     = getCustomerRoleCollection(db)
    const current = await col.findOne({ _id: new ObjectId(id) })

    if (!current) {
      return NextResponse.json({ message: "Customer role not found." }, { status: 404 })
    }

    // Duplicate check within the same sub category
    const duplicate = await col.findOne({
      "subCategory._id": current.subCategory._id,
      name:              { $regex: `^${escapeRegex(name)}$`, $options: "i" },
      _id:               { $ne: new ObjectId(id) },
    })
    if (duplicate) {
      return NextResponse.json(
        { message: "A role with this name already exists in this sub category." },
        { status: 409 }
      )
    }

    const updated = await updateCustomerRole(db, id, name)

    // Cascade to contacts
    db.collection("contacts")
      .updateMany({ "customerRole._id": id }, { $set: { "customerRole.name": name } })
      .catch(e => console.error("[customer-roles PATCH cascade]", e))

    return NextResponse.json(updated, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-roles PATCH]", error)
    return NextResponse.json(
      { message: "Failed to update customer role." },
      { status: 500 }
    )
  }
}

// ── DELETE /api/customer-roles/[id] ──────────────────────────────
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

    // Block if contacts reference this role
    const usageCount = await db.collection("contacts").countDocuments({
      "customerRole._id": id,
      status: { $ne: "deleted" },
    })

    if (usageCount > 0) {
      return NextResponse.json(
        {
          message: `Cannot delete — this role is attached to ${usageCount} ${
            usageCount === 1 ? "contact" : "contacts"
          }.`,
        },
        { status: 409 }
      )
    }

    const deleted = await deleteCustomerRole(db, id)
    if (!deleted) {
      return NextResponse.json({ message: "Customer role not found." }, { status: 404 })
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (error: unknown) {
    console.error("[customer-roles DELETE]", error)
    return NextResponse.json(
      { message: "Failed to delete customer role." },
      { status: 500 }
    )
  }
}

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}