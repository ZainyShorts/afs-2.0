import { NextRequest, NextResponse } from "next/server"
import {
  getCustomerSubPurposeById,
  updateCustomerSubPurpose,
  deleteCustomerSubPurpose,
} from "@/lib/models/customer-purpose"

// ─── GET /api/customer-sub-purposes/[id] ───────────────────

export async function GET(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  const doc = await getCustomerSubPurposeById(id)

  if (!doc) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json(doc)
}

// ─── PATCH /api/customer-sub-purposes/[id] ─────────────────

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

  const name = String(body.name ?? "").trim()

  if (!name) {
    return NextResponse.json(
      { error: "Name is required" },
      { status: 400 }
    )
  }

  if (!body.customerPurposeId) {
    return NextResponse.json(
      { error: "Customer purpose is required" },
      { status: 400 }
    )
  }

  try {
    const result = await updateCustomerSubPurpose(id, {
      name,
      customerPurposeId: body.customerPurposeId,
      investorTypeId: body.investorTypeId ?? "",
    })

    return NextResponse.json(result)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        {
          error:
            "A sub purpose with this name already exists for this purpose.",
        },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: "Failed to update customer sub purpose" },
      { status: 500 }
    )
  }
}

// ─── DELETE /api/customer-sub-purposes/[id] ────────────────

export async function DELETE(
  _: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params

  try {
    const result = await deleteCustomerSubPurpose(id)

    // ✅ FIX: use deletedCount (NOT result truthiness)
    if (!result?.deletedCount) {
      return NextResponse.json(
        { error: "Customer sub purpose not found" },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json(
      { error: "Failed to delete customer sub purpose" },
      { status: 500 }
    )
  }
}