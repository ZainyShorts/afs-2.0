import { NextRequest, NextResponse } from "next/server"
import {
  getAmenityById,
  updateAmenity,
  deleteAmenity,
} from "@/lib/db/facilities-amenities"

interface Params {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const item = await getAmenityById(id)
    if (!item) {
      return NextResponse.json(
        { success: false, message: "Amenity not found." },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, data: item }, { status: 200 })
  } catch (err) {
    console.error("[GET /api/amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to fetch amenity." },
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

    const updated = await updateAmenity(id, name)
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Amenity not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: updated }, { status: 200 })
  } catch (err) {
    console.error("[PATCH /api/amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to update amenity." },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const deleted = await deleteAmenity(id)
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Amenity not found." },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { success: true, message: "Amenity deleted successfully." },
      { status: 200 }
    )
  } catch (err) {
    console.error("[DELETE /api/amenities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to delete amenity." },
      { status: 500 }
    )
  }
}