"use client"

import { useState, useEffect } from "react"

/**
 * A self-contained debounce hook used within the settings page.
 * Use the project-level `useDebounce` for anything outside settings.
 */
export function useLocalDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState<T>(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}