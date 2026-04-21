import { NextRequest, NextResponse } from "next/server"
import {
  getFurnishedStatuses,
  createFurnishedStatus,
  ensureIndexes,
} from "@/lib/models/furnished-status"

await ensureIndexes().catch(console.error)

export async function GET(req: NextRequest) {
  try {
    const sp     = req.nextUrl.searchParams
    const search = sp.get("search") ?? undefined
    const page   = Math.max(1, Number(sp.get("page")  ?? 1))
    const limit  = Math.min(100, Math.max(1, Number(sp.get("limit") ?? 50)))

    const result = await getFurnishedStatuses({ search }, page, limit)
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: "Failed to fetch furnished statuses" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  let body: any
  try { body = await req.json() }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }

  const name = String(body?.name ?? "").trim()
  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 })
  }

  try {
    const created = await createFurnishedStatus({ name })
    return NextResponse.json(created, { status: 201 })
  } catch (error: any) {
    if (error.message?.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to create furnished status" }, { status: 500 })
  }
}