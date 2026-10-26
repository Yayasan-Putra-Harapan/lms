import * as React from "react"
import { Button as BaseButton, buttonVariants } from "@/components/ui/button"
import { type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"

export interface ButtonProps
  extends React.ComponentProps<typeof BaseButton>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, children, disabled, loading = false, leftIcon, rightIcon, ...props }, ref) => {
    return (
      <BaseButton
        ref={ref}
        disabled={disabled || loading}
        className={className}
        {...props}
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        {!loading && leftIcon && <span className="shrink-0">{leftIcon}</span>}
        {children}
        {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </BaseButton>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
export default Button
