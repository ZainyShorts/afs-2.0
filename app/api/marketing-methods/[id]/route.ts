import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  updateMarketingMethod,
  deleteMarketingMethod,
  marketingMethodNameExists,
} from "@/lib/models/MarketingMethod"
import { countMarketingSourcesByMethodId } from "@/lib/models/MarketingSource"

// Utility to extract the ID from the request URL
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
    if (!name) {
      return NextResponse.json({ message: "Name is required." }, { status: 400 })
    }

    const db = await getDatabase()

    if (await marketingMethodNameExists(db, name, id)) {
      return NextResponse.json({ message: "A marketing method with this name already exists." }, { status: 409 })
    }

    const updated = await updateMarketingMethod(db, id, name)
    if (!updated) {
      return NextResponse.json({ message: "Marketing method not found." }, { status: 404 })
    }

    return NextResponse.json(updated, { status: 200 })
  } catch (err) {
    console.error("[marketing-methods PATCH]", err)
    return NextResponse.json({ message: "Failed to update marketing method." }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const id = getIdFromUrl(req)
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid ID." }, { status: 400 })
  }

  try {
    const db = await getDatabase()
    const sourceCount = await countMarketingSourcesByMethodId(db, id)

    if (sourceCount > 0) {
      return NextResponse.json(
        {
          message: `This marketing method is attached to ${sourceCount} source${sourceCount === 1 ? "" : "s"}. Please detach ${sourceCount === 1 ? "it" : "them"} and try again.`,
          sourceCount,
        },
        { status: 409 }
      )
    }

    const deleted = await deleteMarketingMethod(db, id)
    if (!deleted) {
      return NextResponse.json({ message: "Marketing method not found." }, { status: 404 })
    }

    return NextResponse.json({ message: "Deleted successfully." }, { status: 200 })
  } catch (err) {
    console.error("[marketing-methods DELETE]", err)
    return NextResponse.json({ message: "Failed to delete marketing method." }, { status: 500 })
  }
}