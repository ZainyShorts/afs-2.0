import { Db, Collection } from "mongodb"

export interface Amenity {
  _id?: string
  locationId: string
  name: string
  nameArabic: string
  category: "amenity" | "facility"
  description?: string
  quantity?: number
  status: "active" | "inactive"
  createdAt: Date
  updatedAt: Date
}

export interface AmenityFilter {
  locationId?: string
  category?: "amenity" | "facility"
  status?: "active" | "inactive"
  search?: string
}

let amenitiesCollection: Collection<Amenity>

export async function getAmenitiesCollection(db: Db): Promise<Collection<Amenity>> {
  if (!amenitiesCollection) {
    const collection = db.collection<Amenity>("amenities")

    // Create indexes for fast queries on millions of records
    await Promise.all([
      // Compound index: locationId + category for fast filtering
      collection.createIndex(
        { locationId: 1, category: 1, status: 1 },
        { name: "idx_location_category_status" }
      ),

      // Text search index for name and nameArabic
      collection.createIndex(
        { name: "text", nameArabic: "text", description: "text" },
        { name: "idx_text_search" }
      ),

      // Index for status-based queries
      collection.createIndex(
        { status: 1, locationId: 1 },
        { name: "idx_status_location" }
      ),

      // Index for creation time (useful for date-range queries)
      collection.createIndex(
        { createdAt: -1, locationId: 1 },
        { name: "idx_created_location" }
      ),

      // Compound index for fast pagination
      collection.createIndex(
        { locationId: 1, category: 1, createdAt: -1 },
        { name: "idx_location_category_created" }
      ),

      // Index for unique constraint simulation
      collection.createIndex(
        { locationId: 1, name: 1, category: 1 },
        { name: "idx_unique_amenity", unique: false }
      ),
    ])

    amenitiesCollection = collection
  }

  return amenitiesCollection
}

// Validation function
export function validateAmenity(data: Partial<Amenity>): {
  valid: boolean
  errors: Record<string, string>
} {
  const errors: Record<string, string> = {}

  if (!data.locationId?.trim()) {
    errors.locationId = "Location ID is required"
  }

  if (!data.name?.trim()) {
    errors.name = "Name is required"
  } else if (data.name.length > 100) {
    errors.name = "Name must be less than 100 characters"
  }

  if (!data.nameArabic?.trim()) {
    errors.nameArabic = "Arabic name is required"
  } else if (data.nameArabic.length > 100) {
    errors.nameArabic = "Arabic name must be less than 100 characters"
  }

  if (!data.category || !["amenity", "facility"].includes(data.category)) {
    errors.category = "Category must be either 'amenity' or 'facility'"
  }

  if (data.description && data.description.length > 500) {
    errors.description = "Description must be less than 500 characters"
  }

  if (data.quantity !== undefined && data.quantity < 0) {
    errors.quantity = "Quantity cannot be negative"
  }

  if (!data.status || !["active", "inactive"].includes(data.status)) {
    errors.status = "Status must be either 'active' or 'inactive'"
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}