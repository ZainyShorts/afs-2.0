import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  updateMarketingSource,
  deleteMarketingSource,
  marketingSourceNameExistsInMethod,
} from "@/lib/models/MarketingSource"
import { findMarketingMethodById } from "@/lib/models/MarketingMethod"

// Utility to extract ID from URL
function getIdFromUrl(req: NextRequest) {
  const segments = req.nextUrl.pathname.split("/")
  return segments[segments.length - 1]
}

export async function PATCH(req: NextRequest) {
  const id = getIdFromUrl(req)
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
  }

  try {
    const body = await req.json()
    const name = body?.name?.toString().trim()
    const marketingMethodId = body?.marketingMethodId?.toString().trim()

    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }
    if (!marketingMethodId) {
      return NextResponse.json({ message: "Marketing method is required." }, { status: 400 })
    }
    if (!ObjectId.isValid(marketingMethodId)) {
      return NextResponse.json({ message: "Invalid marketing method ID." }, { status: 400 })
    }

    const db = await getDatabase()
    const method = await findMarketingMethodById(db, marketingMethodId)
    if (!method) {
      return NextResponse.json({ message: "Marketing method not found." }, { status: 404 })
    }

    if (await marketingSourceNameExistsInMethod(db, name, marketingMethodId, id)) {
      return NextResponse.json(
        { message: `A marketing source named "${name}" already exists under this method.` },
        { status: 409 }
      )
    }

    const updated = await updateMarketingSource(db, id, name, marketingMethodId)
    if (!updated) {
      return NextResponse.json({ message: "Marketing source not found." }, { status: 404 })
    }

    return NextResponse.json({ ...updated, marketingMethod: method }, { status: 200 })
  } catch (err) {
    console.error("[marketing-sources PATCH]", err)
    return NextResponse.json({ message: "Failed to update marketing source." }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = getIdFromUrl(req)
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
  }

  try {
    const db = await getDatabase()
    const deleted = await deleteMarketingSource(db, id)
    if (!deleted) {
      return NextResponse.json({ message: "Marketing source not found." }, { status: 404 })
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (err) {
    console.error("[marketing-sources DELETE]", err)
    return NextResponse.json({ message: "Failed to delete marketing source." }, { status: 500 })
  }
}