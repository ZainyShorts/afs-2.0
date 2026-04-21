import { NextRequest, NextResponse } from "next/server"
import { getUserById, updateUser, deleteUser } from "@/lib/models/users"

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const user = await getUserById(id)
    if (!user)
      return NextResponse.json({ error: "User not found" }, { status: 404 })

    return NextResponse.json(user)
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  let body: any

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const { id } = await params

  const missing = ["firstName", "lastName", "email", "department"].filter(
    (f) => !body[f] || String(body[f]).trim() === ""
  )

  if (missing.length) {
    return NextResponse.json(
      { error: "Missing required fields", missing },
      { status: 400 }
    )
  }

  try {
    const updated = await updateUser(id, {
      firstName: String(body.firstName).trim(),
      lastName: String(body.lastName).trim(),
      email: String(body.email).trim().toLowerCase(),
      phone: body.phone ?? "",
      address: body.address ?? "",
      department: body.department,
    })

    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      )
    }

    console.error("PUT /api/users/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await deleteUser(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE /api/users/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to delete user" },
      { status: 500 }
    )
  }
}