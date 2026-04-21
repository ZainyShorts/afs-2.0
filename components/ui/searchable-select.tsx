// src/components/ui/searchable-select.tsx
"use client"

import { useState, useEffect, useRef } from "react"
import { Search, ChevronDown, X, Loader2, CheckCircle2 } from "lucide-react"

export interface SearchableOption {
  value: string
  label: string
  sublabel?: string
  /** Any extra fields callers attach (e.g. id, _id, meta) */
  [key: string]: unknown
}

interface SearchableSelectProps {
  placeholder?: string
  value: string
  /** Called with (value, fullOption) so callers can read extra fields like `id` */
  onChange: (value: string, option: SearchableOption | null) => void
  fetchOptions: (search: string) => Promise<SearchableOption[]>
  disabled?: boolean
  clearable?: boolean
  /** Pre-populate the display label when value is set externally (e.g. edit mode) */
  initialLabel?: string
  /** Minimum chars before fetch fires (default 0 = fetch on open) */
  minChars?: number
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export function SearchableSelect({
  placeholder = "Search…",
  value,
  onChange,
  fetchOptions,
  disabled = false,
  clearable = true,
  initialLabel = "",
  minChars = 0,
}: SearchableSelectProps) {
  const [open, setOpen]               = useState(false)
  const [search, setSearch]           = useState("")
  const [options, setOptions]         = useState<SearchableOption[]>([])
  const [loading, setLoading]         = useState(false)
  const [selectedLabel, setSelectedLabel] = useState(initialLabel)

  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef     = useRef<HTMLInputElement>(null)

  const debouncedSearch = useDebounce(search, 300)

  // ── Close on outside click ─────────────────────────────────
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch("")
      }
    }
    document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [])

  // ── Fetch on open or search change ─────────────────────────
  useEffect(() => {
    if (!open) return
    if (debouncedSearch.length < minChars) {
      if (minChars > 0) { setOptions([]); return }
    }
    let cancelled = false
    setLoading(true)
    fetchOptions(debouncedSearch)
      .then((res) => { if (!cancelled) setOptions(res) })
      .catch(() => { if (!cancelled) setOptions([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [open, debouncedSearch, fetchOptions, minChars])

  // ── Sync selectedLabel when value changes externally ───────
  useEffect(() => {
    if (!value) { setSelectedLabel(""); return }
    const found = options.find((o) => o.value === value)
    if (found) { setSelectedLabel(found.label); return }
    // Fall back to initialLabel when options haven't loaded yet (edit mode)
    if (initialLabel) setSelectedLabel(initialLabel)
  }, [value, options, initialLabel])

  const handleOpen = () => {
    if (disabled) return
    setOpen(true)
    setSearch("")
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  const handleSelect = (opt: SearchableOption) => {
    setSelectedLabel(opt.label)
    setOpen(false)
    setSearch("")
    onChange(opt.value, opt)   // ← pass full option as second arg
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    setSelectedLabel("")
    setSearch("")
    onChange("", null)         // ← null when cleared
  }

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger */}
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled}
        className={`
          w-full flex items-center gap-2 px-3 py-2 h-9 rounded-md border border-input bg-white text-sm
          hover:border-primary/50 transition-colors text-left
          focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2
          disabled:cursor-not-allowed disabled:opacity-50
          ${open ? "border-primary ring-2 ring-ring ring-offset-2" : ""}
        `}
      >
        <Search className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
        <span className={`flex-1 truncate ${selectedLabel ? "text-foreground" : "text-muted-foreground"}`}>
          {selectedLabel || placeholder}
        </span>
        {clearable && value && !open ? (
          <X
            className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground flex-shrink-0"
            onClick={handleClear}
          />
        ) : (
          <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg overflow-hidden">
          {/* Search input */}
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Type to search…"
                className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted/50 rounded-md border-0 outline-none focus:ring-1 focus:ring-primary/30 placeholder:text-muted-foreground"
              />
              {loading && (
                <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground animate-spin" />
              )}
            </div>
          </div>

          {/* Options list */}
          <div className="max-h-56 overflow-y-auto">
            {loading && options.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading…
              </div>
            ) : options.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                {search.length > 0 ? `No results for "${search}"` : "No options available"}
              </div>
            ) : (
              options.map((opt) => {
                const isSelected = opt.value === value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`
                      w-full flex items-center gap-2 px-3 py-2.5 text-sm text-left hover:bg-muted/60 transition-colors
                      ${isSelected ? "bg-primary/5 text-primary" : "text-foreground"}
                    `}
                  >
                    <span className="flex-1 min-w-0">
                      <span className="block truncate font-medium">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="block truncate text-xs text-muted-foreground">{opt.sublabel}</span>
                      )}
                    </span>
                    {isSelected && <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}