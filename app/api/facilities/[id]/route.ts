import { NextRequest, NextResponse } from "next/server"
import {
  getFacilityById,
  updateFacility,
  deleteFacility,
} from "@/lib/db/facilities-amenities"

interface Params {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const item = await getFacilityById(id)
    if (!item) {
      return NextResponse.json(
        { success: false, message: "Facility not found." },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, data: item }, { status: 200 })
  } catch (err) {
    console.error("[GET /api/facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to fetch facility." },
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

    const updated = await updateFacility(id, name)
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Facility not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: updated }, { status: 200 })
  } catch (err) {
    console.error("[PATCH /api/facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to update facility." },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const deleted = await deleteFacility(id)
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Facility not found." },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { success: true, message: "Facility deleted successfully." },
      { status: 200 }
    )
  } catch (err) {
    console.error("[DELETE /api/facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to delete facility." },
      { status: 500 }
    )
  }
}