import { NextRequest, NextResponse } from "next/server"
import {
  updateFacility,
  deleteFacility,
  getFacilityById
} from "@/lib/db/project-facilities-amenities"

// ⚠️ params is async in latest Next.js
type Params = { params: Promise<{ id: string }> }

// ─── PATCH /api/project-facilities/[id] ─────────────────────

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ IMPORTANT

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

    // Optional: check if exists first
    const existing = await getFacilityById(id)
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Facility not found." },
        { status: 404 }
      )
    }

    const updated = await updateFacility(id, name)

    return NextResponse.json(
      { success: true, data: updated },
      { status: 200 }
    )
  } catch (err) {
    console.error("[PATCH /api/project-facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to update facility." },
      { status: 500 }
    )
  }
}

// ─── DELETE /api/project-facilities/[id] ────────────────────

export async function DELETE(_: NextRequest, { params }: Params) {
  try {
    const { id } = await params // ✅ IMPORTANT

    const existing = await getFacilityById(id)
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Facility not found." },
        { status: 404 }
      )
    }

    await deleteFacility(id)

    return NextResponse.json(
      { success: true, message: "Facility deleted successfully." },
      { status: 200 }
    )
  } catch (err) {
    console.error("[DELETE /api/project-facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to delete facility." },
      { status: 500 }
    )
  }
}