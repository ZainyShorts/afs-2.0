import { NextRequest, NextResponse } from "next/server"
import {
  getOutdoorAreaById,
  updateOutdoorArea,
  deleteOutdoorArea,
} from "@/lib/models/outdoor-areas"

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const area = await getOutdoorAreaById(id)
    if (!area) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json(area)
  } catch {
    return NextResponse.json({ error: "Failed to fetch outdoor area" }, { status: 500 })
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  let body: any
  try { body = await req.json() }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }

  const { name, type } = body ?? {}
  if (!name || !String(name).trim()) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 })
  }
  if (!["balcony", "terrace"].includes(type)) {
    return NextResponse.json({ error: "Type must be 'balcony' or 'terrace'." }, { status: 400 })
  }

  try {
    const updated = await updateOutdoorArea(id, {
      name: String(name).trim(),
      type,
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error.message?.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to update outdoor area" }, { status: 500 })
  }
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    await deleteOutdoorArea(id)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Failed to delete outdoor area" }, { status: 500 })
  }
}