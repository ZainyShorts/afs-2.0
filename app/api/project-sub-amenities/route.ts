import { NextRequest, NextResponse } from "next/server"
import { getSubAmenities, createSubAmenity } from "@/lib/db/project-facilities-amenities"

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get("search") ?? undefined
    const data = await getSubAmenities(search)
    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    console.error("[GET /api/project-sub-amenities]", err)
    return NextResponse.json(
      { success: false, message: "Failed to fetch sub-amenities." },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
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

    const item = await createSubAmenity(name)
    return NextResponse.json({ success: true, data: item }, { status: 201 })
  } catch (err) {
    console.error("[POST /api/project-sub-amenities]", err)
    return NextResponse.json(
      { success: false, message: "Failed to create sub-amenity." },
      { status: 500 }
    )
  }
}