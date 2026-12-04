<?php

namespace App\Console\Commands;

use App\Services\Mdm\MdmApiClient;
use App\Services\Mdm\MdmSyncService;
use Illuminate\Console\Command;
use Throwable;

class SyncMdmCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'mdm:sync
        {--entity=all : Entitas yang disinkronkan (all|units|academic_years|subjects|parents|teachers|students|users|classes|class_members)}
        {--check : Hanya mengecek koneksi ke API MDM}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sinkronisasi data statis/master dari REST API Master Data Management (MDM)';

    /**
     * Execute the console command.
     */
    public function handle(MdmApiClient $client, MdmSyncService $syncService): int
    {
        if ($this->option('check')) {
            $this->info('Memeriksa koneksi ke API MDM: '.config('services.mdm.base_url'));
            $check = $client->checkConnection();

            if (! $check['ok']) {
                $this->error('Gagal terhubung ke API MDM: '.$check['message']);

                return self::FAILURE;
            }

            $userName = $check['user']['name'] ?? 'Token API Aktif';
            $this->info("Koneksi berhasil ({$userName}).");

            return self::SUCCESS;
        }

        $entity = (string) $this->option('entity');
        $this->info("Memulai sinkronisasi MDM ({$entity})...");

        try {
            $results = $syncService->sync($entity, null, 'cli');
        } catch (Throwable $e) {
            $this->error('Sinkronisasi gagal: '.$e->getMessage());

            return self::FAILURE;
        }

        $rows = [];
        foreach ($results as $name => $summary) {
            $rows[] = [
                $name,
                $summary['fetched'],
                $summary['created'],
                $summary['updated'],
            ];
        }

        $this->table(['Entitas', 'Diambil', 'Dibuat', 'Diperbarui'], $rows);
        $this->info('Sinkronisasi MDM selesai.');

        return self::SUCCESS;
    }
}
