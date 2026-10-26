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

  const resolvedVariant = type === "destructive" ? "destructive" : variant || "default"

  return (
    <BaseAlert variant={resolvedVariant} className={cn("text-sm", className)} {...props}>
      {icon && getIcon()}
      {title && <AlertTitle>{title}</AlertTitle>}
      {description && <AlertDescription>{description}</AlertDescription>}
      {children}
    </BaseAlert>
  )
}

export { BaseAlert, AlertTitle, AlertDescription, AlertAction }
export default Alert
