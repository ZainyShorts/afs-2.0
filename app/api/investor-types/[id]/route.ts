import { NextRequest, NextResponse } from "next/server"
import {
  getInvestorTypeById,
  updateInvestorType,
  deleteInvestorType,
} from "@/lib/models/customer-purpose"

// ─── GET /api/investor-types/[id] ───────────────────────────

export async function GET(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  const doc = await getInvestorTypeById(id)

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json(doc)
}

// ─── PATCH /api/investor-types/[id] ─────────────────────────

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  let body: any

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    )
  }

  if (!body.name || String(body.name).trim() === "") {
    return NextResponse.json(
      { error: "Name is required" },
      { status: 400 }
    )
  }

  try {
    const result = await updateInvestorType(
      id,
      String(body.name).trim()
    )

    return NextResponse.json(result)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "An investor type with this name already exists." },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: "Failed to update investor type" },
      { status: 500 }
    )
  }
}

// ─── DELETE /api/investor-types/[id] ────────────────────────


export async function DELETE(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params // ✅ FIX: unwrap Promise

    if (!id) {
      return NextResponse.json(
        { error: "Invalid ID" },
        { status: 400 }
      )
    }

    const result = await deleteInvestorType(id)

    // ✅ FIX: check deletedCount (NOT result truthiness)
    if (!result?.deletedCount) {
      return NextResponse.json(
        { error: "Investor type not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete investor type" },
      { status: 500 }
    )
  }
}