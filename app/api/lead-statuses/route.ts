import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllLeadStatuses,
  createLeadStatus,
  leadStatusNameExists,
  ensureLeadStatusIndexesAndSeed,
} from "@/lib/models/LeadStatus"

export async function GET(req: NextRequest) {
  try {
    const db     = await getDatabase()
    await ensureLeadStatusIndexesAndSeed(db)
    const search = req.nextUrl.searchParams.get("search")?.trim()
    const data   = await findAllLeadStatuses(db, search || undefined)
    return NextResponse.json(data, { status: 200 })
  } catch (err) {
    console.error("[lead-statuses GET]", err)
    return NextResponse.json({ message: "Failed to fetch lead statuses." }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()
    const name = body?.name?.toString().trim()

    if (!name) return NextResponse.json({ message: "Name is required." }, { status: 400 })

    await ensureLeadStatusIndexesAndSeed(db)

    if (await leadStatusNameExists(db, name)) {
      return NextResponse.json({ message: "A lead status with this name already exists." }, { status: 409 })
    }

    const created = await createLeadStatus(db, name)
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error("[lead-statuses POST]", err)
    return NextResponse.json({ message: "Failed to create lead status." }, { status: 500 })
  }
}