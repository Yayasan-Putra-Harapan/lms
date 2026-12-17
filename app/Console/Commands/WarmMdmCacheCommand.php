<?php

namespace App\Console\Commands;

use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Console\Command;

class WarmMdmCacheCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'mdm:warm-cache';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Warm up MDM master data cache atomically in the background';

    /**
     * Execute the console command.
     */
    public function handle(MdmMasterDataService $mdm): int
    {
        $this->info('Memulai warm-up cache Master Data (MDM)...');

        $result = $mdm->warmCache();

        if ($result['skipped'] ?? false) {
            $this->warn('Proses warm-up cache sedang berjalan di proses lain, dilewati.');

            return self::SUCCESS;
        }

        if (! ($result['ok'] ?? false)) {
            $this->error('Gagal memperbarui cache MDM: '.($result['error'] ?? 'Unknown error'));

            return self::FAILURE;
        }

        $counts = $result['counts'] ?? [];
        $this->info(sprintf(
            'Cache MDM v%d berhasil diperbarui dalam %d ms (units=%d, classes=%d/%d aktif, teachers=%d, subjects=%d, guru_mapel=%d, schedules=%d, students_indexed=%d).',
            $result['version'] ?? 1,
            $result['duration_ms'] ?? 0,
            $counts['units'] ?? 0,
            $counts['active_classes'] ?? 0,
            $counts['classes'] ?? 0,
            $counts['teachers'] ?? 0,
            $counts['subjects'] ?? 0,
            $counts['guru_mapel'] ?? 0,
            $counts['schedules'] ?? 0,
            $counts['students_indexed'] ?? 0,
        ));

        return self::SUCCESS;
    }
}
