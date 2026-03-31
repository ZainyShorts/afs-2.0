"use client"

import { useState } from "react"
import { Sidebar } from "@/components/sidebar"
import { AddLocationModal, LocationFormData } from "@/components/add-location-modal"
import { Button } from "@/components/ui/button"
import { Plus, Search, Building2, MapPin } from "lucide-react"
import { Input } from "@/components/ui/input"

// Sample data for the table
const sampleLocations: LocationFormData[] = [
  {
    country: "United Arab Emirates",
    city: "Dubai",
    roadLocation: "Sheikh Zayed Road",
    developmentEnglishName: "Palm Jumeirah",
    developmentArabicName: "نخلة جميرا",
    locationQuality: "A",
    subDevelopment: "Fronds",
    buaAreaSqft: "50000",
    facilityAreaSqft: "10000",
    amenitiesAreaSqft: "5000",
    totalLandSizeSqft: "65000",
    costLandAed: "5000000",
    costInfrastructureAed: "2000000",
    costOtherAed: "500000",
    costTotalAed: "7500000",
    costTotalPerSqftAed: "115",
  },
  {
    country: "United Arab Emirates",
    city: "Abu Dhabi",
    roadLocation: "Corniche Road",
    developmentEnglishName: "Saadiyat Island",
    developmentArabicName: "جزيرة السعديات",
    locationQuality: "A",
    subDevelopment: "Cultural District",
    buaAreaSqft: "80000",
    facilityAreaSqft: "15000",
    amenitiesAreaSqft: "8000",
    totalLandSizeSqft: "103000",
    costLandAed: "8000000",
    costInfrastructureAed: "3500000",
    costOtherAed: "750000",
    costTotalAed: "12250000",
    costTotalPerSqftAed: "119",
  },
  {
    country: "Saudi Arabia",
    city: "Riyadh",
    roadLocation: "King Fahd Road",
    developmentEnglishName: "KAFD",
    developmentArabicName: "مركز الملك عبدالله المالي",
    locationQuality: "B",
    subDevelopment: "Tower District",
    buaAreaSqft: "120000",
    facilityAreaSqft: "25000",
    amenitiesAreaSqft: "12000",
    totalLandSizeSqft: "157000",
    costLandAed: "12000000",
    costInfrastructureAed: "5000000",
    costOtherAed: "1200000",
    costTotalAed: "18200000",
    costTotalPerSqftAed: "116",
  },
]

export default function Home() {
  const [currentPage, setCurrentPage] = useState("master-location")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [locations, setLocations] = useState<LocationFormData[]>(sampleLocations)
  const [searchQuery, setSearchQuery] = useState("")

  const handleAddLocation = (data: LocationFormData) => {
    setLocations((prev) => [...prev, data])
  }

  const filteredLocations = locations.filter(
    (loc) =>
      loc.developmentEnglishName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.country.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatNumber = (value: string) => {
    const num = parseFloat(value)
    if (isNaN(num)) return value
    return num.toLocaleString()
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />

      {/* Main Content */}
      <main className="lg:pl-72 min-h-screen">
        <div className="p-4 pt-16 lg:pt-4 lg:p-8">
          {currentPage === "master-location" ? (
            <>
              {/* Page Header */}
              <div className="mb-8">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                      Add Master Location
                    </h1>
                    <p className="text-muted-foreground mt-1">
                      Manage and add development locations
                    </p>
                  </div>
                  <Button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Add Location
                  </Button>
                </div>
              </div>

              {/* Search & Stats */}
              <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="relative w-full sm:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search locations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-white"
                  />
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{filteredLocations.length}</span>
                  {filteredLocations.length === 1 ? "location" : "locations"} found
                </div>
              </div>

              {/* Table Container with Horizontal Scroll */}
              <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[1800px]">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Country
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          City
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Road Location
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Development (EN)
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Development (AR)
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Quality
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Sub Dev
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          BUA (Sqft)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Facility (Sqft)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Amenities (Sqft)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Total Land (Sqft)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Cost Land (AED)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Cost Infra (AED)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Cost Other (AED)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Cost Total (AED)
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Cost/Sqft (AED)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredLocations.map((location, index) => (
                        <tr
                          key={index}
                          className="hover:bg-muted/30 transition-colors"
                        >
                          <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap">
                            {location.country}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap">
                            {location.city}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-muted-foreground whitespace-nowrap">
                            {location.roadLocation}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-foreground whitespace-nowrap">
                            {location.developmentEnglishName}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground whitespace-nowrap" dir="rtl">
                            {location.developmentArabicName}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-xs font-semibold text-primary">
                              {location.locationQuality}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-sm text-muted-foreground whitespace-nowrap">
                            {location.subDevelopment}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.buaAreaSqft)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.facilityAreaSqft)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.amenitiesAreaSqft)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.totalLandSizeSqft)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.costLandAed)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.costInfrastructureAed)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.costOtherAed)}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.costTotalAed)}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-foreground text-right whitespace-nowrap font-mono">
                            {formatNumber(location.costTotalPerSqftAed)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {filteredLocations.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-4">
                      <MapPin className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground text-center">
                      No locations found. Click &quot;Add Location&quot; to create one.
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Facilities & Amenities Page */
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center mb-6">
                <Building2 className="h-10 w-10 text-muted-foreground" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2 text-center">
                Add Facilities & Amenities
              </h1>
              <p className="text-muted-foreground text-center max-w-md">
                This section is coming soon. You&apos;ll be able to manage facilities and amenities here.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Add Location Modal */}
      <AddLocationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddLocation}
      />
    </div>
  )
}
