import { getDatabase } from "../mongodb"
import { ObjectId } from "mongodb"

const DB   = process.env.MONGODB_URI ?? "your_db"
const COLL = "users"

export interface UserDoc {
  _id?:        string
  firstName:   string
  lastName:    string
  email:       string
  phone:       string
  address:     string
  department:  "Sales" | "Sales Coordination" | "Database Management"
  status:      "active" | "inactive"
  createdAt:   string
  updatedAt:   string
}

export interface UserFormData {
  firstName:  string
  lastName:   string
  email:      string
  phone:      string
  address:    string
  department: string
}

// ✅ Cleaner async version (no .then)
async function col() {
  const db = await getDatabase()
  return db.collection(COLL)
}

// ✅ Ensure indexes
export async function ensureIndexes() {
  try {
    const c = await col()
    await c.createIndex({ email: 1 }, { unique: true, sparse: true })
    await c.createIndex({
      firstName: "text",
      lastName: "text",
      email: "text",
      department: "text",
    })
  } catch (error) {
    console.error("Error creating indexes:", error)
    throw error
  }
}

// ✅ Get users with filters, sorting, pagination
export async function getUsers(
  filters: { search?: string; department?: string; status?: string },
  sort: { field: string; order: 1 | -1 },
  page: number,
  limit: number
) {
  try {
    const c = await col()
    const query: Record<string, any> = {}

    if (filters.search && filters.search.length >= 3) {
      query.$or = [
        { firstName:  { $regex: filters.search, $options: "i" } },
        { lastName:   { $regex: filters.search, $options: "i" } },
        { email:      { $regex: filters.search, $options: "i" } },
        { department: { $regex: filters.search, $options: "i" } },
      ]
    }

    if (filters.department) query.department = filters.department
    if (filters.status)     query.status     = filters.status

    const total = await c.countDocuments(query)

    const data = await c
      .find(query)
      .sort({ [sort.field]: sort.order })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray()

    return {
      data: data.map((d) => ({ ...d, _id: d._id.toString() })),
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        limit,
      },
    }
  } catch (error) {
    console.error("Error fetching users:", error)
    throw error
  }
}

// ✅ Create user
export async function createUser(
  data: Omit<UserDoc, "_id" | "createdAt" | "updatedAt">
) {
  try {
    const c = await col()
    const now = new Date().toISOString()

    const res = await c.insertOne({
      ...data,
      createdAt: now,
      updatedAt: now,
    })

    return {
      ...data,
      _id: res.insertedId.toString(),
      createdAt: now,
      updatedAt: now,
    }
  } catch (error: any) {
    if (error.code === 11000) {
      throw new Error("Email already exists")
    }
    console.error("Error creating user:", error)
    throw error
  }
}

// ✅ Update user
export async function updateUser(id: string, data: Partial<UserDoc>) {
  try {
    const c = await col()
    const now = new Date().toISOString()

    const { _id, createdAt, ...rest } = data as any

    await c.updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...rest, updatedAt: now } }
    )

    return getUserById(id)
  } catch (error) {
    console.error("Error updating user:", error)
    throw error
  }
}

// ✅ Get single user
export async function getUserById(id: string) {
  try {
    const c = await col()
    const doc = await c.findOne({ _id: new ObjectId(id) })

    if (!doc) return null

    return { ...doc, _id: doc._id.toString() }
  } catch (error) {
    console.error("Error fetching user:", error)
    throw error
  }
}

// ✅ Delete user
export async function deleteUser(id: string) {
  try {
    const c = await col()
    await c.deleteOne({ _id: new ObjectId(id) })
    return { success: true }
  } catch (error) {
    console.error("Error deleting user:", error)
    throw error
  }
}