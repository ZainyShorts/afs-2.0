"use client"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { 
  Building2, 
  MapPin, 
  Menu, 
  X,
  Phone,
  FolderKanban,
  Users,
  Home,
  Settings,
  ClipboardList,
} from "lucide-react"
import { useState } from "react"
import { ShelvingUnit } from "lucide-react"

const navItems = [
  { id: "home", label: "Add Master Location", icon: Home, href: "/dashboard/home" },
  { id: "facilities-and-amenities", label: "Add Facilities & Amenities", icon: Building2, href: "/dashboard/facilities-and-amenities" }, 
  { id: "contacts", label: "Contact List", icon: Phone, href: "/dashboard/contacts"}, 
  { id: "projects", label: "Projects", icon: FolderKanban, href: "/dashboard/projects"},  
          { id: "Project-Inventory", label: "Project Inventory", icon: ShelvingUnit, href: "/dashboard/project-inventory"},

    // { id: "Customers", label: "Customer Category", icon: Users, href: "/dashboard/customer-categories"},
  // { id: "users", label: "Users", icon: Users, href: "/dashboard/users"}, 
    // { id: "lead-status", label: "Add Lead Status", icon: Users, href: "/dashboard/lead-status"},  
        { id: "lead", label: "Leads", icon: Users, href: "/dashboard/leads"},
                // { id: "Marketing", label: "Marketing", icon: Users, href: "/dashboard/marketing"},



  { id: "settings", label: "Settings", icon: Settings, href: "/dashboard/settings"}
]

export function Sidebar() {
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const pathname = usePathname()
  const router = useRouter()

  return (
    <>
      {/* Mobile Menu Button */}
      <button onClick={() => setIsMobileOpen(true)} className="fixed top-4 left-4 z-50 lg:hidden p-2 rounded-lg bg-white border border-border shadow-sm hover:bg-accent transition-colors">
        <Menu className="h-5 w-5 text-foreground" />
      </button>

      {isMobileOpen && <div className="fixed inset-0 bg-black/20 z-40 lg:hidden" onClick={() => setIsMobileOpen(false)} />}

      <aside className={cn("fixed top-0 left-0 z-50 h-full w-72 bg-white border-r border-border flex flex-col transition-transform duration-300 lg:translate-x-0", isMobileOpen ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg text-foreground">Property Admin</span>
          </div>
          <button onClick={() => setIsMobileOpen(false)} className="lg:hidden p-1.5 rounded-md hover:bg-accent transition-colors">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6">
          <p className="px-3 mb-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">Management</p>
          <ul className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <li key={item.id}>
                  <button
                    onClick={() => { router.push(item.href); setIsMobileOpen(false) }}
                    className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200", isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                  >
                    <Icon className={cn("h-5 w-5 flex-shrink-0", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                    <span>{item.label}</span>
                    {isActive && <span className="ml-auto h-2 w-2 rounded-full bg-primary-foreground" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="px-6 py-4 border-t border-border">
          <p className="text-xs text-muted-foreground">© 2026 Property Admin</p>
        </div>
      </aside>
    </>
  )
}