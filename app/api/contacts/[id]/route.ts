// src/app/api/contacts/[id]/route.ts
import { NextRequest, NextResponse } from "next/server"
import { getContactById, updateContact, deleteContact, getContacts } from "@/lib/models/contact"
import { ObjectId } from "mongodb"

function cleanObject(obj: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== null && v !== undefined && v !== "")
  )
}

/**
 * GET /api/contacts/[id]
 *
 * Two modes:
 *  1. ID mode   - [id] is a valid ObjectId  -> returns single contact
 *  2. Filter mode - [id] is "search" or any non-ObjectId string + query params
 *                 -> proxies to getContacts() with filters (useful for dropdowns)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sp = request.nextUrl.searchParams

    // ID mode
    if (ObjectId.isValid(id)) {
      const contact = await getContactById(id)
      if (!contact) {
        return NextResponse.json({ error: "Contact not found" }, { status: 404 })
      }
      return NextResponse.json({ success: true, data: contact })
    }

    // Filter mode - id can be "search", "filter", "list" etc.
    const filters = cleanObject({
      search: sp.get("search") ?? undefined,
      customerSegment: sp.get("customerSegment") ?? undefined,
      customerMasterCategory: sp.get("customerMasterCategory") ?? undefined,
      customerSubCategory: sp.get("customerSubCategory") ?? undefined,
      market: sp.get("market") ?? undefined,
      productFocus: sp.get("productFocus") ?? undefined,
      status: sp.get("status") ?? undefined,
    })

    const sortField = sp.get("sortBy") ?? "createdAt"
    const sortOrder = sp.get("sortOrder") === "asc" ? (1 as const) : (-1 as const)
    const page = Math.max(1, Number(sp.get("page")) || 1)
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit")) || 50))

    const result = await getContacts(
      filters,
      { field: sortField, order: sortOrder },
      page,
      limit
    )

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    })
  } catch (error) {
    console.error("GET /api/contacts/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch contact(s)", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT /api/contacts/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid contact ID" }, { status: 400 })
    }

    const body = await request.json()
    const result = await updateContact(id, body)

    if (!result) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update contact", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// DELETE /api/contacts/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid contact ID" }, { status: 400 })
    }

    const result = await deleteContact(id)

    if (!result) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: "Contact deleted successfully" })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to delete contact", details: (error as Error).message },
      { status: 500 }
    )
  }
}