import * as React from "react"
import { router } from "@inertiajs/react"
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react"

interface FlashMessages {
  success?: string | null
  error?: string | null
  warning?: string | null
  info?: string | null
}

export function FlashToast({
  flash,
  errors,
}: {
  flash?: FlashMessages
  errors?: Record<string, string | string[]>
}) {
  const [visible, setVisible] = React.useState(false)
  const [active, setActive] = React.useState<{
    type: "success" | "error" | "warning" | "info"
    title: string
    message: string
    key: number
  } | null>(null)

  const triggerFromPayload = React.useCallback(
    (nextFlash?: FlashMessages, nextErrors?: Record<string, string | string[]>) => {
      const firstError = nextErrors ? Object.values(nextErrors)[0] : undefined
      const errorMessage = Array.isArray(firstError) ? firstError[0] : firstError

      if (nextFlash?.error) {
        setActive({ type: "error", title: "Terjadi Kesalahan", message: nextFlash.error, key: Date.now() })
        setVisible(true)
      } else if (errorMessage) {
        setActive({ type: "error", title: "Validasi Gagal", message: errorMessage, key: Date.now() })
        setVisible(true)
      } else if (nextFlash?.warning) {
        setActive({ type: "warning", title: "Perhatian", message: nextFlash.warning, key: Date.now() })
        setVisible(true)
      } else if (nextFlash?.success) {
        setActive({ type: "success", title: "Berhasil", message: nextFlash.success, key: Date.now() })
        setVisible(true)
      } else if (nextFlash?.info) {
        setActive({ type: "info", title: "Informasi", message: nextFlash.info, key: Date.now() })
        setVisible(true)
      }
    },
    []
  )

  React.useEffect(() => {
    triggerFromPayload(flash, errors)
  }, [flash, errors, triggerFromPayload])

  React.useEffect(() => {
    const removeSuccess = router.on("success", (event) => {
      const pageProps = event.detail.page.props as {
        flash?: FlashMessages
        errors?: Record<string, string | string[]>
      }
      triggerFromPayload(pageProps.flash, pageProps.errors)
    })

    const removeError = router.on("error", (event) => {
      const nextErrors = event.detail.errors as Record<string, string | string[]>
      triggerFromPayload(undefined, nextErrors)
    })

    return () => {
      removeSuccess()
      removeError()
    }
  }, [triggerFromPayload])

  React.useEffect(() => {
    if (!visible) return
    const timer = setTimeout(() => setVisible(false), 4500)
    return () => clearTimeout(timer)
  }, [visible, active])

  if (!visible || !active) {
    return null
  }

  const styles = {
    success: "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/90 dark:border-emerald-800 dark:text-emerald-100",
    error: "bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/90 dark:border-rose-800 dark:text-rose-100",
    warning: "bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/90 dark:border-amber-800 dark:text-amber-100",
    info: "bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/90 dark:border-sky-800 dark:text-sky-100",
  }[active.type]

  const Icon = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  }[active.type]

  const iconColor = {
    success: "text-emerald-600 dark:text-emerald-400",
    error: "text-rose-600 dark:text-rose-400",
    warning: "text-amber-600 dark:text-amber-400",
    info: "text-sky-600 dark:text-sky-400",
  }[active.type]

  return (
    <div
      key={active.key}
      className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[100] animate-in fade-in slide-in-from-top-3 duration-200"
    >
      <div className={`rounded-xl border p-3.5 shadow-lg backdrop-blur-md flex items-start gap-3 ${styles}`}>
        <Icon className={`size-5 shrink-0 mt-0.5 ${iconColor}`} />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold">{active.title}</p>
          <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{active.message}</p>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="p-1 rounded-md opacity-60 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
          aria-label="Tutup notifikasi"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}

export default FlashToast
