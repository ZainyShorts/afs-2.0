import { NextRequest, NextResponse } from "next/server"
import {
  getSubFacilityById,
  updateSubFacility,
  deleteSubFacility,
} from "@/lib/db/project-facilities-amenities"

interface Params {
  params: Promise<{ id: string }>
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const item = await getSubFacilityById(id)
    if (!item) {
      return NextResponse.json(
        { success: false, message: "Project Sub-facility not found." },
        { status: 404 }
      )
    }
    return NextResponse.json({ success: true, data: item }, { status: 200 })
  } catch (err) {
    console.error("[GET /api/project-sub-facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to fetch sub-facility." },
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

    const updated = await updateSubFacility(id, name)
    if (!updated) {
      return NextResponse.json(
        { success: false, message: "Sub-facility not found." },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: updated }, { status: 200 })
  } catch (err) {
    console.error("[PATCH /api/project-sub-facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to update sub-facility." },
      { status: 500 }
    )
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const deleted = await deleteSubFacility(id)
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Sub-facility not found." },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { success: true, message: "Sub-facility deleted successfully." },
      { status: 200 }
    )
  } catch (err) {
    console.error("[DELETE /api/project-sub-facilities/:id]", err)
    return NextResponse.json(
      { success: false, message: "Failed to delete sub-facility." },
      { status: 500 }
    )
  }
}