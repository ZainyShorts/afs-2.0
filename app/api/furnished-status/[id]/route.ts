import { NextRequest, NextResponse } from "next/server"
import {
  getFurnishedStatusById,
  updateFurnishedStatus,
  deleteFurnishedStatus,
} from "@/lib/models/furnished-status"

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    const status = await getFurnishedStatusById(id)
    if (!status) return NextResponse.json({ error: "Not found" }, { status: 404 })
    return NextResponse.json(status)
  } catch {
    return NextResponse.json({ error: "Failed to fetch furnished status" }, { status: 500 })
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

  const name = String(body?.name ?? "").trim()
  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 })
  }

  try {
    const updated = await updateFurnishedStatus(id, { name })
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error.message?.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to update furnished status" }, { status: 500 })
  }
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  try {
    await deleteFurnishedStatus(id)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: "Failed to delete furnished status" }, { status: 500 })
  }
}