// src/app/api/contacts/route.ts
import { NextRequest, NextResponse } from "next/server"
import {
  ensureIndexes,
  createContact,
  getContacts,
  QueryFilters,
} from "@/lib/models/contact"

let indexesInitialized = false

async function initIndexes() {
  if (!indexesInitialized) {
    try {
      await ensureIndexes()
      indexesInitialized = true
    } catch (e) {
      console.error("Index init failed:", e)
    }
  }
}

// ─── Helpers ──────────────────────────────────────────────────
function cleanObject(obj: Record<string, any>) {
  Object.keys(obj).forEach((key) => {
    if (
      obj[key] === undefined ||
      obj[key] === null ||
      obj[key] === ""
    ) {
      delete obj[key]
    }
  })
  return obj
}

// ─── GET ──────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  await initIndexes()

  try {
    const sp = request.nextUrl.searchParams

    const filters: QueryFilters = cleanObject({
      search: sp.get("search") ?? undefined,
      customerSegment: sp.get("customerSegment") ?? undefined,
      customerMasterCategory: sp.get("customerMasterCategory") ?? undefined,
      customerSubCategory: sp.get("customerSubCategory") ?? undefined,
      market: sp.get("market") ?? undefined,
      productFocus: sp.get("productFocus") ?? undefined,
      status: sp.get("status") as "active" | "inactive" | null,
    })

    const sortField = sp.get("sortBy") ?? "createdAt"
    const sortOrder = sp.get("sortOrder") === "asc" ? 1 : -1
    const page = Math.max(1, Number(sp.get("page")) || 1)
    const limit = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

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
    console.error("GET /contacts error:", error)

    return NextResponse.json(
      {
        error: "Failed to fetch contacts",
        details: (error as Error).message,
      },
      { status: 500 }
    )
  }
}

// ─── POST ─────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  await initIndexes()

  let body: any

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    )
  }

  // ✅ Required fields
  const requiredFields = [
    "customerSegment",
    "customerMasterCategory",
    "customerSubCategory",
    "companyName",
    "contactName",
    "market",
  ]

  const missing = requiredFields.filter(
    (f) => !body[f] || body[f].toString().trim() === ""
  )

  if (missing.length) {
    return NextResponse.json(
      { error: "Missing required fields", missing },
      { status: 400 }
    )
  }

  try {
    const result = await createContact({
      customerSegment: body.customerSegment,
      customerMasterCategory: body.customerMasterCategory,
      customerSubCategory: body.customerSubCategory,
      companyName: body.companyName,
      contactName: body.contactName,
      designation: body.designation ?? "",
      decisionLevel: body.decisionLevel ?? "",
      market: body.market,

      // ✅ FIX: always array
      productFocus: Array.isArray(body.productFocus)
        ? body.productFocus
        : body.productFocus
        ? [body.productFocus]
        : [],

      notes: body.notes ?? "",
      email: body.email ?? "",
      mobile: body.mobile ?? "",
      tel: body.tel ?? "",
      whatsApp: body.whatsApp ?? "",
      website: body.website ?? "",
      officeAddress: body.officeAddress ?? "",
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error("POST /contacts error:", error)

    return NextResponse.json(
      {
        error: "Failed to create contact",
        details: (error as Error).message,
      },
      { status: 500 }
    )
  }
}