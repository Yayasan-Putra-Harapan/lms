export { cn } from "cn"

/**
 * Strip trailing academic year/semester suffix (e.g. "(2026 Ganjil)") from MDM class names.
 */
export function formatShortClassName(className: string): string {
  return className
    .replace(/\s*\([^)]*(?:\d{4}|ganjil|genap)[^)]*\)\s*$/i, "")
    .trim()
}
