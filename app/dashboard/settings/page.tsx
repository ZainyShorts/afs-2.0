"use client"

import { useState }           from "react"
import { Settings, Megaphone,CreditCard, Activity, Layers, Users, Sofa, Tag,TreePalm, BedDouble, LayoutGrid, Target } from "lucide-react"
import { Sidebar }             from "@/components/sidebar"

import type { SettingsSection } from "@/lib/types"
import { MarketingSection }          from "@/components/sections/marketing-section"
import { LeadStatusSection }         from "@/components/sections/lead-status-section"
import { ProductTypeSection }        from "@/components/sections/product-type-section"
import { UsersSection }              from "@/components/sections/users-section"
import { CustomerHierarchySection } from "@/components/sections/customer-categories-section"
import { BedroomsSection }           from "@/components/sections/bedrooms-section"
import { AdditionalRoomsSection }    from "@/components/sections/additional-rooms-section"
import { CustomerPurposeSection }    from "@/components/sections/customer-purpose-section" 
import { OutdoorAreaSection } from "@/components/sections/outdoor-area-section" 
import { FurnishedStatusSection } from "@/components/sections/furnished-status-section" 
import { PaymentPlansSection } from "@/components/sections/payment-plan"


// ─── Nav config ───────────────────────────────────────────────────────────────

const NAV_ITEMS: {
  id: SettingsSection
  label: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  accent: string
}[] = [
  {
    id: "marketing",
    label: "Marketing",
    description: "Methods & sources",
    icon: Megaphone,
    accent: "text-sky-400",
  },
  {
    id: "lead-status",
    label: "Lead Status",
    description: "Pipeline stages",
    icon: Activity,
    accent: "text-violet-400",
  },
  {
    id: "product-type",
    label: "Product Type",
    description: "Asset classes & categories",
    icon: Layers,
    accent: "text-emerald-400",
  },
  {
    id: "users",
    label: "Users",
    description: "Team members",
    icon: Users,
    accent: "text-amber-400",
  },
  {
    id: "customer-categories",
    label: "Customer Categories",
    description: "Master & sub categories",
    icon: Tag,
    accent: "text-rose-400",
  },
  {
    id: "bedrooms",
    label: "Bedrooms",
    description: "Bedroom count options",
    icon: BedDouble,
    accent: "text-sky-400",
  },
  {
    id: "additional-rooms",
    label: "Additional Rooms",
    description: "Master & sub room categories",
    icon: LayoutGrid,
    accent: "text-violet-400",
  }, 
  { id: "payment-plans", label: "Payment Plans", description: "Project payment schedules", icon: CreditCard, accent: "text-indigo-400" },

  {
    id: "customer-purpose",
    label: "Customer Purpose",
    description: "Investor types & purposes",
    icon: Target,
    accent: "text-indigo-400",
  }, 
  {
  id: "outdoor-areas",
  label: "Outdoor Areas",
  description: "Balcony & terrace options",
  icon: TreePalm,
  accent: "text-emerald-400",
}, 
{
  id: "furnished-status",
  label: "Furnished Status",
  description: "Furnishing condition options",
  icon: Sofa,
  accent: "text-amber-400",
},
]

// ─── Section renderer ─────────────────────────────────────────────────────────

function ActiveSection({ section }: { section: SettingsSection }) {
  switch (section) {
    case "marketing":           return <MarketingSection />
    case "lead-status":         return <LeadStatusSection />
    case "product-type":        return <ProductTypeSection />
    case "users":               return <UsersSection />
    case "customer-categories": return <CustomerHierarchySection />
    case "bedrooms":            return <BedroomsSection />
    case "additional-rooms":    return <AdditionalRoomsSection />
    case "customer-purpose":    return <CustomerPurposeSection /> 
    case "outdoor-areas": return <OutdoorAreaSection /> 
    case "furnished-status": return <FurnishedStatusSection /> 
    case "payment-plans": return <PaymentPlansSection />


  }
}

// ─── Settings page ────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState<SettingsSection>("marketing")
  const active = NAV_ITEMS.find(n => n.id === activeSection)!

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <Sidebar />

      <main className="lg:pl-72 min-h-screen flex flex-col">
        {/* ── Sticky header ──────────────────────────────────────────────── */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 shadow-sm">
          {/* Title row */}
          <div className="px-6 pt-5 pb-3 flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-slate-900 flex items-center justify-center shrink-0">
              <Settings className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-none">Settings</h1>
              <p className="text-xs text-slate-400 mt-0.5">Configure your workspace</p>
            </div>
          </div>

          {/* Tab strip */}
          <nav className="px-4 flex gap-0.5 overflow-x-auto scrollbar-hide">
            {NAV_ITEMS.map(({ id, label, icon: Icon, accent }) => {
              const isActive = activeSection === id
              return (
                <button
                  key={id}
                  onClick={() => setActiveSection(id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all shrink-0 ${
                    isActive
                      ? "border-slate-900 text-slate-900"
                      : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? "text-slate-900" : accent}`} />
                  {label}
                </button>
              )
            })}
          </nav>
        </div>

        {/* ── Section content ─────────────────────────────────────────────── */}
        <div className="flex-1 p-6 lg:p-8">
          <div className="max-w-5xl">
            {/* Section heading */}
            <div className="mb-6">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                    {active.label}
                  </h2>
                  <p className="text-sm text-slate-400 mt-0.5">{active.description}</p>
                </div>
                <active.icon className={`h-5 w-5 mt-1 shrink-0 ${active.accent}`} />
              </div>
              <div className="mt-4 h-px bg-slate-200" />
            </div>

            <ActiveSection section={activeSection} />
          </div>
        </div>
      </main>
    </div>
  )
}