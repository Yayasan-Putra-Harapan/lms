import * as React from "react"
import {
  Alert as BaseAlert,
  AlertTitle,
  AlertDescription,
  AlertAction,
} from "@/components/ui/alert"
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react"
import { cn } from "cn"

export interface AlertProps
  extends Omit<React.ComponentProps<typeof BaseAlert>, "title"> {
  title?: React.ReactNode
  description?: React.ReactNode
  type?: "default" | "info" | "success" | "warning" | "destructive"
  icon?: boolean
}

export function Alert({
  title,
  description,
  type = "default",
  icon = true,
  className,
  children,
  variant,
  ...props
}: AlertProps) {
  const getIcon = () => {
    switch (type) {
      case "info":
        return <Info className="size-4 text-blue-500" />
      case "success":
        return <CheckCircle2 className="size-4 text-emerald-500" />
      case "warning":
        return <AlertTriangle className="size-4 text-amber-500" />
      case "destructive":
        return <AlertCircle className="size-4 text-rose-500" />
      default:
        return <Info className="size-4 text-muted-foreground" />
    }
  }

  const typeClasses = {
    info: "border-sky-200/80 bg-sky-50/70 text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-100",
    success: "border-emerald-200/80 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-100",
    warning: "border-amber-200/80 bg-amber-50/70 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100",
    destructive: "border-destructive/30 bg-destructive/5 text-destructive dark:border-destructive/40 dark:bg-destructive/15",
    default: "",
  }[type]

  const resolvedVariant = type === "destructive" ? "destructive" : variant || "default"

  return (
    <BaseAlert variant={resolvedVariant} className={cn("rounded-xl px-3.5 py-3 text-sm", typeClasses, className)} {...props}>
      {icon && getIcon()}
      {title && <AlertTitle>{title}</AlertTitle>}
      {description && <AlertDescription>{description}</AlertDescription>}
      {children}
    </BaseAlert>
  )
}

export { BaseAlert, AlertTitle, AlertDescription, AlertAction }
export default Alert
