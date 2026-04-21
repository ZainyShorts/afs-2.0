import { NextRequest, NextResponse } from "next/server"
import {
  updateAmenity,
  deleteAmenity,
  getAmenityById
} from "@/lib/db/project-facilities-amenities"

// ⚠️ params is async in latest Next.js
type Params = { params: Promise<{ id: string }> }

// ─── PATCH /api/project-amenities/[id] ─────────────────────

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ required

    const body = await req.json()
    const name: string = (body?.name ?? "").trim()

    if (!name) {
      return NextResponse.json(
        { success: false, message: "Name is required." },
        { status: 400 }
      )
    }

    if (name.length > 100) {
      return NextResponse.json(
        { success: false, message: "Name must be 100 characters or fewer." },
        { status: 400 }
      )
    }

    // Optional existence check
    const existing = await getAmenityById(id)
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Amenity not found." },
        { status: 404 }
      )
    }

    const updated = await updateAmenity(id, name)

    return NextResponse.json(
      { success: true, data: updated },
      { status: 200 }
    )
  } catch (err) {
    console.error("[PATCH /api/project-amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to update amenity." },
      { status: 500 }
    )
  }
}

// ─── DELETE /api/project-amenities/[id] ────────────────────

export async function DELETE(_: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ required

    const existing = await getAmenityById(id)
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Amenity not found." },
        { status: 404 }
      )
    }

    await deleteAmenity(id)

    return NextResponse.json(
      { success: true, message: "Amenity deleted successfully." },
      { status: 200 }
    )
  } catch (err) {
    console.error("[DELETE /api/project-amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to delete amenity." },
      { status: 500 }
    )
  }
}