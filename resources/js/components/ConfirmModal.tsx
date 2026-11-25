import * as React from "react"
import { Modal } from "@/components/Modal"
import { Button } from "@/components/Button"
import { AlertTriangle, AlertCircle, Info, CheckCircle2, Trash2 } from "lucide-react"

export interface ConfirmModalProps {
  open: boolean
  onClose: () => void
  onConfirm?: () => void
  title?: React.ReactNode
  message?: React.ReactNode
  confirmText?: string
  cancelText?: string
  variant?: "danger" | "warning" | "info" | "success"
  icon?: React.ReactNode
  loading?: boolean
  showCancel?: boolean
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title = "Konfirmasi Aksi",
  message,
  confirmText = "Lanjutkan",
  cancelText = "Batal",
  variant = "danger",
  icon,
  loading = false,
  showCancel = true,
}: ConfirmModalProps) {
  const getIcon = () => {
    if (icon) {
      const colorClass =
        variant === "danger"
          ? "bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400"
          : variant === "warning"
          ? "bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
          : variant === "success"
          ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
          : "bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400"

      return (
        <div className={`size-11 rounded-full ${colorClass} flex items-center justify-center shrink-0`}>
          {icon}
        </div>
      )
    }

    switch (variant) {
      case "danger":
        return (
          <div className="size-11 rounded-full bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400 flex items-center justify-center shrink-0">
            <Trash2 className="size-5" />
          </div>
        )
      case "warning":
        return (
          <div className="size-11 rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="size-5" />
          </div>
        )
      case "success":
        return (
          <div className="size-11 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="size-5" />
          </div>
        )
      case "info":
      default:
        return (
          <div className="size-11 rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Info className="size-5" />
          </div>
        )
    }
  }

  const getConfirmButtonVariant = () => {
    switch (variant) {
      case "danger":
        return "destructive"
      default:
        return "default"
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="md"
      showCloseButton={!loading}
      footer={
        <div className="flex items-center justify-end gap-2 w-full pt-2">
          {showCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              {cancelText}
            </Button>
          )}
          <Button
            type="button"
            variant={getConfirmButtonVariant()}
            onClick={() => {
              if (onConfirm) {
                onConfirm()
              } else {
                onClose()
              }
            }}
            loading={loading}
            className={
              variant === "warning"
                ? "bg-amber-600 hover:bg-amber-700 text-white"
                : undefined
            }
          >
            {confirmText}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-4">
        {getIcon()}
        <div className="space-y-1.5 flex-1">
          <h3 className="text-base font-semibold text-foreground">
            {title}
          </h3>
          {message && (
            <div className="text-sm text-muted-foreground leading-relaxed">
              {message}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

export function AlertModal({
  open,
  onClose,
  title = "Pemberitahuan",
  message,
  buttonText = "Mengerti",
  variant = "info",
}: {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  message?: React.ReactNode
  buttonText?: string
  variant?: "info" | "success" | "warning" | "danger"
}) {
  return (
    <ConfirmModal
      open={open}
      onClose={onClose}
      title={title}
      message={message}
      confirmText={buttonText}
      variant={variant}
      showCancel={false}
    />
  )
}

export default ConfirmModal
