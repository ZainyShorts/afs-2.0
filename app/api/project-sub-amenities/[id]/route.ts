import { NextRequest, NextResponse } from "next/server"
import {
  getSubAmenityById,
  updateSubAmenity,
  deleteSubAmenity,
} from "@/lib/db/project-facilities-amenities"

interface Params {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const item = await getSubAmenityById(id)
    if (!item) {
      return NextResponse.json(
        { success: false, message: "Project Sub-amenity not found." },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, data: item }, { status: 200 })
  } catch (err) {
    console.error("[GET /api/project-sub-amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to fetch sub-amenity." },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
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

    const updated = await updateSubAmenity(id, name)
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Sub-amenity not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: updated }, { status: 200 })
  } catch (err) {
    console.error("[PATCH /api/project-sub-amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to update sub-amenity." },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const deleted = await deleteSubAmenity(id)
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Sub-amenity not found." },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { success: true, message: "Sub-amenity deleted successfully." },
      { status: 200 }
    )
  } catch (err) {
    console.error("[DELETE /api/project-sub-amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to delete Project sub-amenity." },
      { status: 500 }
    )
  }
}