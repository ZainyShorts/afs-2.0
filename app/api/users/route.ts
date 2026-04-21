import { NextRequest, NextResponse } from "next/server"
import { ensureIndexes, createUser, getUsers } from "@/lib/models/users"

let ready = false
async function init() {
  if (!ready) { await ensureIndexes().catch(console.error); ready = true }
}

export async function GET(request: NextRequest) {
  await init()
  const sp = request.nextUrl.searchParams

  const filters = {
    search:     sp.get("search")     ?? undefined,
    department: sp.get("department") ?? undefined,
    status:     sp.get("status")     ?? undefined,
  }
  Object.keys(filters).forEach((k) => (filters as any)[k] === undefined && delete (filters as any)[k])

  const sortField = sp.get("sortBy")    ?? "createdAt"
  const sortOrder = sp.get("sortOrder") === "asc" ? (1 as const) : (-1 as const)
  const page      = Math.max(1,   Number(sp.get("page"))  || 1)
  const limit     = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getUsers(filters, { field: sortField, order: sortOrder }, page, limit)
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("GET /api/users error:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  await init()

  let body: any
  try { body = await request.json() }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }

  const missing = ["firstName", "lastName", "email", "department"].filter(
    (f) => !body[f] || String(body[f]).trim() === ""
  )
  if (missing.length) {
    return NextResponse.json({ error: "Missing required fields", missing }, { status: 400 })
  }

  try {
    const result = await createUser({
      firstName:  String(body.firstName).trim(),
      lastName:   String(body.lastName).trim(),
      email:      String(body.email).trim().toLowerCase(),
      phone:      body.phone   ?? "",
      address:    body.address ?? "",
      department: body.department,
      status:     "active",
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 })
    }
    console.error("POST /api/users error:", error)
    return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
  }
}