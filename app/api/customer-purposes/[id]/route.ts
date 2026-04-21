import { NextRequest, NextResponse } from "next/server"
import {
  getCustomerPurposeById,
  updateCustomerPurpose,
  deleteCustomerPurpose,
} from "@/lib/models/customer-purpose"

// ─── GET /api/customer-purposes/[id] ────────────────────────

export async function GET(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  const doc = await getCustomerPurposeById(id)

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json(doc)
}

// ─── PATCH /api/customer-purposes/[id] ─────────────────────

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

  if (!body.investorTypeId) {
    return NextResponse.json(
      { error: "Investor type is required" },
      { status: 400 }
    )
  }

  try {
    const result = await updateCustomerPurpose(id, {
      name: String(body.name).trim(),
      investorTypeId: body.investorTypeId,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        {
          error:
            "A purpose with this name already exists for this investor type.",
        },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: "Failed to update customer purpose" },
      { status: 500 }
    )
  }
}

// ─── DELETE /api/customer-purposes/[id] ────────────────────

export async function DELETE(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params // ✅ FIX HERE

    if (!id) {
      return NextResponse.json(
        { error: "Invalid ID" },
        { status: 400 }
      )
    }

    const result = await deleteCustomerPurpose(id)

    // ✅ IMPORTANT: check deletedCount properly
    if (!result?.deletedCount) {
      return NextResponse.json(
        { error: "Customer purpose not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete customer purpose" },
      { status: 500 }
    )
  }
}