import * as React from "react"
import { Head, router } from "@inertiajs/react"
import { AdminLayout } from "@/Layouts/AdminLayout"
import {
  RefreshCw,
  PlugZap,
  CheckCircle2,
  XCircle,
  Database,
  Clock,
  ShieldCheck,
  History,
  Play,
} from "lucide-react"
import { Badge } from "@/components/Badge"
import { Button } from "@/components/Button"
import { Alert } from "@/components/Alert"
import { StatCard } from "@/components/StatCard"
import { SectionCard } from "@/components/SectionCard"
import { EmptyState } from "@/components/EmptyState"
import { TablePagination, useTablePagination } from "@/components/TablePagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/Table"

interface EntityItem {
  key: string
  label: string
  endpoint: string
  local_count: number
  last_synced_at: string | null
}

interface SyncLogItem {
  id: number
  entity: string
  trigger_type: string
  triggered_by_name: string
  status: "running" | "success" | "failed" | string
  total_fetched: number
  created_count: number
  updated_count: number
  error_message: string | null
  started_at: string | null
  finished_at: string | null
}

interface MdmSyncProps {
  config: {
    base_url: string
    has_token: boolean
    auth_enabled: boolean
  }
  entities: EntityItem[]
  logs: SyncLogItem[]
}

export default function MdmSyncIndex({ config, entities = [], logs = [] }: MdmSyncProps) {
  const [checking, setChecking] = React.useState(false)
  const [syncingEntity, setSyncingEntity] = React.useState<string | null>(null)
  const logPagination = useTablePagination(logs, 10)

  const handleCheckConnection = () => {
    setChecking(true)
    router.post(
      "/admin/mdm-sync/check",
      {},
      {
        preserveScroll: true,
        onFinish: () => setChecking(false),
      }
    )
  }

  const handleSync = (entity: string) => {
    setSyncingEntity(entity)
    router.post(
      "/admin/mdm-sync/run",
      { entity },
      {
        preserveScroll: true,
        onFinish: () => setSyncingEntity(null),
      }
    )
  }

  const formatTimestamp = (value: string | null) => {
    if (!value) return "Belum pernah"
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) return value
    return parsed.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const totalSyncedRecords = entities.reduce((sum, e) => sum + e.local_count, 0)
  const lastSuccessLog = logs.find((l) => l.status === "success")

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge variant="success">Berhasil</Badge>
      case "failed":
        return <Badge variant="destructive">Gagal</Badge>
      case "running":
        return <Badge variant="info">Berjalan</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <AdminLayout
      title="Sinkronisasi Master Data (MDM)"
      subtitle="Tarik dan perbarui data non-transaksional (unit, tahun ajaran, mapel, guru, siswa, orang tua, dan kelas) dari server MDM."
      actions={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCheckConnection}
            loading={checking}
            disabled={syncingEntity !== null}
            leftIcon={<PlugZap className="size-3.5" />}
          >
            Cek Koneksi
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => handleSync("all")}
            loading={syncingEntity === "all"}
            disabled={checking || (syncingEntity !== null && syncingEntity !== "all")}
            leftIcon={<RefreshCw className="size-3.5" />}
          >
            Sinkronkan Semua
          </Button>
        </div>
      }
    >
      <Head title="Sinkronisasi MDM" />

      {!config.has_token && (
        <Alert
          type="warning"
          title="Token API MDM Belum Dikonfigurasi"
          description="Isi variabel MDM_API_TOKEN pada file .env agar LMS dapat terhubung ke server Master Data."
        />
      )}

      {/* Ringkasan Status & Konfigurasi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Status Token API"
          value={config.has_token ? "Terpasang" : "Belum Diisi"}
          subtext={config.base_url}
          icon={config.has_token ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
          tone={config.has_token ? "emerald" : "rose"}
        />

        <StatCard
          label="Total Data Tersinkron"
          value={totalSyncedRecords.toLocaleString("id-ID")}
          subtext={`Dari ${entities.length} entitas master`}
          icon={<Database className="size-5" />}
          tone="blue"
        />

        <StatCard
          label="Login Hybrid MDM"
          value={config.auth_enabled ? "Aktif" : "Non-Aktif"}
          subtext="Validasi /v1/auth/login"
          icon={<ShieldCheck className="size-5" />}
          tone={config.auth_enabled ? "purple" : "amber"}
        />

        <StatCard
          label="Sinkronisasi Terakhir"
          value={lastSuccessLog ? lastSuccessLog.entity : "-"}
          subtext={lastSuccessLog?.finished_at || "Belum ada riwayat"}
          icon={<Clock className="size-5" />}
          tone="navy"
        />
      </div>

      {/* Daftar Entitas MDM & Tombol Sync Per Entitas */}
      <SectionCard
        title="Entitas Master Data"
        subtitle="Klik Sinkronkan pada masing-masing baris untuk menarik pembaruan entitas tertentu saja, tanpa mengubah data lokal yang ditambah manual."
        icon={<Database className="size-4" />}
        badge={<Badge variant="secondary">{entities.length} Entitas</Badge>}
        noPadding
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Entitas</TableHead>
              <TableHead>Endpoint API</TableHead>
              <TableHead className="text-center">Data Terhubung (MDM)</TableHead>
              <TableHead>Terakhir Disinkronkan</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entities.map((entity) => {
              const isBusy = syncingEntity === entity.key
              return (
                <TableRow key={entity.key}>
                  <TableCell className="font-semibold text-xs text-foreground">
                    {entity.label}
                  </TableCell>
                  <TableCell>
                    <code className="text-[11px] font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                      GET {entity.endpoint}
                    </code>
                  </TableCell>
                  <TableCell className="text-center font-semibold text-xs tabular-nums">
                    {entity.local_count.toLocaleString("id-ID")}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatTimestamp(entity.last_synced_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      loading={isBusy}
                      disabled={checking || (syncingEntity !== null && !isBusy)}
                      onClick={() => handleSync(entity.key)}
                      leftIcon={<Play className="size-3" />}
                    >
                      Sinkronkan
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </SectionCard>

      {/* Riwayat Sinkronisasi */}
      <SectionCard
        title="Riwayat Sinkronisasi"
        subtitle="25 aktivitas sinkronisasi terakhir (manual dari panel Admin maupun CLI / Scheduler)"
        icon={<History className="size-4" />}
        noPadding
      >
        {logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<History className="size-5" />}
              title="Belum Ada Riwayat Sinkronisasi"
              description="Jalankan Cek Koneksi atau Sinkronkan Semua untuk mulai mencatat riwayat sinkronisasi MDM."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>Entitas</TableHead>
                <TableHead>Pemicu</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Diambil</TableHead>
                <TableHead className="text-center">Dibuat</TableHead>
                <TableHead className="text-center">Diperbarui</TableHead>
                <TableHead>Catatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logPagination.paginatedItems.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {log.finished_at || log.started_at || "-"}
                  </TableCell>
                  <TableCell className="text-xs font-semibold text-foreground">
                    {log.entity}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{log.triggered_by_name}</span>
                    <span className="ml-1.5 text-[10px] uppercase px-1.5 py-0.5 rounded bg-muted">
                      {log.trigger_type}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {getStatusBadge(log.status)}
                  </TableCell>
                  <TableCell className="text-center text-xs tabular-nums">
                    {log.total_fetched}
                  </TableCell>
                  <TableCell className="text-center text-xs tabular-nums text-emerald-600 font-medium">
                    +{log.created_count}
                  </TableCell>
                  <TableCell className="text-center text-xs tabular-nums text-primary font-medium">
                    {log.updated_count}
                  </TableCell>
                  <TableCell className="text-xs text-destructive max-w-xs truncate" title={log.error_message || undefined}>
                    {log.error_message || "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {logs.length > 0 && (
          <TablePagination
            page={logPagination.page}
            totalPages={logPagination.totalPages}
            totalItems={logPagination.totalItems}
            perPage={logPagination.perPage}
            startItem={logPagination.startItem}
            endItem={logPagination.endItem}
            onPageChange={logPagination.setPage}
            onPerPageChange={logPagination.setPerPage}
          />
        )}
      </SectionCard>
    </AdminLayout>
  )
}
