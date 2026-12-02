import * as React from "react"
import { cn } from "cn"

export interface BrandLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  showText?: boolean
  title?: string
  subtitle?: string
  inverted?: boolean
  className?: string
  imageClassName?: string
}

const sizeMap = {
  xs: "size-7 rounded-lg p-0.5",
  sm: "size-9 rounded-xl p-1",
  md: "size-11 rounded-xl p-1",
  lg: "size-14 rounded-2xl p-1.5",
  xl: "size-20 rounded-2xl p-2",
}

export function BrandLogo({
  size = "sm",
  showText = false,
  title = "LMS Putra Harapan",
  subtitle = "Yayasan Putra Harapan",
  inverted = false,
  className,
  imageClassName,
}: BrandLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div
        className={cn(
          "shrink-0 bg-white ring-1 ring-black/5 shadow-xs flex items-center justify-center overflow-hidden",
          sizeMap[size],
          imageClassName
        )}
      >
        <img
          src="/logo-yayasan.jpg"
          alt="Logo Yayasan Putra Harapan"
          className="h-full w-full object-contain"
        />
      </div>

      {showText && (
        <div className="min-w-0">
          <div
            className={cn(
              "font-bold leading-tight tracking-tight truncate",
              size === "lg" || size === "xl" ? "text-base" : "text-sm",
              inverted ? "text-white" : "text-foreground"
            )}
          >
            {title}
          </div>
          {subtitle && (
            <div
              className={cn(
                "text-[11px] leading-tight truncate mt-0.5",
                inverted ? "text-sky-100/85" : "text-muted-foreground"
              )}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default BrandLogo
