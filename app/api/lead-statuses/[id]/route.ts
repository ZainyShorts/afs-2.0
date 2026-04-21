import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import { updateLeadStatus, deleteLeadStatus, leadStatusNameExists } from "@/lib/models/LeadStatus"
import { countLeadsByStatusId } from "@/lib/models/lead"

// Utility to get ID from the URL path
function getIdFromUrl(req: NextRequest) {
  const segments = req.nextUrl.pathname.split("/")
  return segments[segments.length - 1]
}

export async function PATCH(req: NextRequest) {
  const id = getIdFromUrl(req)
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
  }

  try {
    const body = await req.json()
    const name = body?.name?.toString().trim()
    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }

    const db = await getDatabase()
    if (await leadStatusNameExists(db, name, id)) {
      return NextResponse.json({ message: "A lead status with this name already exists." }, { status: 409 })
    }

    const updated = await updateLeadStatus(db, id, name)
    if (!updated) {
      return NextResponse.json({ message: "Lead status not found." }, { status: 404 })
    }

    return NextResponse.json(updated, { status: 200 })
  } catch (err) {
    console.error("[lead-statuses PATCH]", err)
    return NextResponse.json({ message: "Failed to update lead status." }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = getIdFromUrl(req)
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
  }

  try {
    const db = await getDatabase()
    const leadCount = await countLeadsByStatusId(db, id)

    if (leadCount > 0) {
      return NextResponse.json(
        {
          message: `This lead status is attached to ${leadCount} lead${leadCount === 1 ? "" : "s"}. Please reassign ${leadCount === 1 ? "it" : "them"} before deleting.`,
          leadCount,
        },
        { status: 409 }
      )
    }

    const deleted = await deleteLeadStatus(db, id)
    if (!deleted) {
      return NextResponse.json({ message: "Lead status not found." }, { status: 404 })
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (err) {
    console.error("[lead-statuses DELETE]", err)
    return NextResponse.json({ message: "Failed to delete lead status." }, { status: 500 })
  }
}