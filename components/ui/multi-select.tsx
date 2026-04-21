"use client"

import { useState, useRef, useEffect } from "react"
import { Search, X, Check, ChevronDown, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export interface SelectOption {
  _id: string
  name: string
}

interface MultiSelectProps {
  label: string
  options: SelectOption[]
  selected: SelectOption[]
  onChange: (selected: SelectOption[]) => void
  onSearch: (query: string) => void
  loading?: boolean
  placeholder?: string
}

export function MultiSelect({
  label,
  options,
  selected,
  onChange,
  onSearch,
  loading = false,
  placeholder = "Search...",
}: MultiSelectProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const handleSearch = (value: string) => {
    setQuery(value)
    onSearch(value)
  }

  const toggle = (option: SelectOption) => {
    const exists = selected.some((s) => s._id === option._id)
    onChange(exists ? selected.filter((s) => s._id !== option._id) : [...selected, option])
  }

  const remove = (id: string) => onChange(selected.filter((s) => s._id !== id))

  return (
    <div ref={ref} className="relative">
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "w-full min-h-10 px-3 py-2 text-left text-sm bg-white border border-input rounded-md",
          "flex flex-wrap items-center gap-1.5 hover:border-ring transition-colors",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0"
        )}
      >
        {selected.length === 0 ? (
          <span className="text-muted-foreground">{`Select ${label}`}</span>
        ) : (
          selected.map((item) => (
            <span
              key={item._id}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full"
            >
              {item.name}
              {/* ✅ span instead of button — fixes nested button hydration error */}
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); remove(item._id) }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.stopPropagation()
                    remove(item._id)
                  }
                }}
                className="hover:text-primary/60 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </span>
            </span>
          ))
        )}
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground ml-auto shrink-0 transition-transform", open && "rotate-180")} />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-border rounded-md shadow-lg">
          {/* Search */}
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted/40 border border-transparent rounded focus:outline-none focus:border-ring"
              />
            </div>
          </div>

          {/* Options */}
          <ul className="max-h-52 overflow-y-auto py-1">
            {loading ? (
              <li className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading...
              </li>
            ) : options.length === 0 ? (
              <li className="py-6 text-center text-sm text-muted-foreground">No results found</li>
            ) : (
              options.map((opt) => {
                const isSelected = selected.some((s) => s._id === opt._id)
                return (
                  <li key={opt._id}>
                    <button
                      type="button"
                      onClick={() => toggle(opt)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/50 transition-colors"
                    >
                      <span className={cn(
                        "h-4 w-4 rounded border flex items-center justify-center shrink-0",
                        isSelected ? "bg-primary border-primary" : "border-input"
                      )}>
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </span>
                      {opt.name}
                    </button>
                  </li>
                )
              })
            )}
          </ul>

          {/* Footer count */}
          {selected.length > 0 && (
            <div className="px-3 py-2 border-t border-border flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{selected.length} selected</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs text-red-600 hover:underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}