import * as React from "react"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "cn"

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectFieldProps {
  label?: string
  error?: string
  helperText?: string
  placeholder?: string
  options?: SelectOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string | null) => void
  disabled?: boolean
  containerClassName?: string
  className?: string
  children?: React.ReactNode
}

export function SelectField({
  label,
  error,
  helperText,
  placeholder = "Pilih opsi...",
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  containerClassName,
  className,
  children,
}: SelectFieldProps) {
  const generatedId = React.useId()

  return (
    <div className={cn("w-full space-y-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={generatedId}
          className="text-xs font-medium text-foreground tracking-tight block"
        >
          {label}
        </label>
      )}
      <Select
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <SelectTrigger
          id={generatedId}
          className={cn(
            "w-full",
            error && "border-destructive focus-visible:ring-destructive/30",
            className
          )}
          aria-invalid={!!error}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options
            ? options.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                >
                  {option.label}
                </SelectItem>
              ))
            : children}
        </SelectContent>
      </Select>
      {error && (
        <p className="text-xs text-destructive font-medium tracking-tight">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="text-xs text-muted-foreground">{helperText}</p>
      )}
    </div>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
export default Select
