import * as React from "react"
import { Input as BaseInput } from "@/components/ui/input"
import { cn } from "cn"

export interface InputProps extends React.ComponentProps<"input"> {
  label?: string
  error?: string
  helperText?: string
  containerClassName?: string
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, containerClassName, label, error, helperText, id, ...props }, ref) => {
    const generatedId = React.useId()
    const inputId = id || generatedId

    return (
      <div className={cn("w-full space-y-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-foreground tracking-tight block"
          >
            {label}
          </label>
        )}
        <BaseInput
          id={inputId}
          ref={ref}
          className={cn(error && "border-destructive focus-visible:ring-destructive/30", className)}
          aria-invalid={!!error}
          {...props}
        />
        {error && (
          <p className="text-xs text-destructive font-medium tracking-tight">
            {error}
          </p>
        )}
        {!error && helperText && (
          <p className="text-xs text-muted-foreground">
            {helperText}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
export default Input
