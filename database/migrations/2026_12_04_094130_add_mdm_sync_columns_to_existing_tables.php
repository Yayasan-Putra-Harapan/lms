<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('schools', function (Blueprint $table): void {
            $table->timestamp('mdm_synced_at')->nullable()->after('total_karyawan');
        });

        Schema::table('academic_years', function (Blueprint $table): void {
            $table->timestamp('mdm_synced_at')->nullable()->after('total_kelas');
        });

        Schema::table('subjects', function (Blueprint $table): void {
            $table->string('kelompok')->nullable()->after('code');
            $table->unsignedInteger('beban_jam')->nullable()->after('kelompok');
            $table->text('keterangan')->nullable()->after('beban_jam');
            $table->timestamp('mdm_synced_at')->nullable()->after('keterangan');
        });

        Schema::table('student_classes', function (Blueprint $table): void {
            $table->string('kode_kelas')->nullable()->after('mdm_id');
            $table->unsignedInteger('kapasitas')->nullable()->after('level');
            $table->timestamp('mdm_synced_at')->nullable()->after('kapasitas');
        });

        Schema::table('class_student', function (Blueprint $table): void {
            $table->unsignedBigInteger('mdm_id')->nullable()->unique()->after('id');
            $table->date('tanggal_masuk')->nullable()->after('student_id');
            $table->string('status')->nullable()->after('tanggal_masuk');
            $table->text('keterangan')->nullable()->after('status');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->string('username')->nullable()->unique()->after('name');
            $table->boolean('is_aktif')->default(true)->after('identifier');
            $table->unsignedBigInteger('mdm_karyawan_id')->nullable()->after('mdm_id');
            $table->unsignedBigInteger('mdm_siswa_id')->nullable()->after('mdm_karyawan_id');
            $table->unsignedBigInteger('mdm_orang_tua_id')->nullable()->after('mdm_siswa_id');
            $table->string('foto_url')->nullable()->after('is_aktif');
            $table->timestamp('mdm_synced_at')->nullable()->after('foto_url');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['username']);
            $table->dropColumn([
                'username',
                'is_aktif',
                'mdm_karyawan_id',
                'mdm_siswa_id',
                'mdm_orang_tua_id',
                'foto_url',
                'mdm_synced_at',
            ]);
        });

        Schema::table('class_student', function (Blueprint $table): void {
            $table->dropUnique(['mdm_id']);
            $table->dropColumn(['mdm_id', 'tanggal_masuk', 'status', 'keterangan']);
        });

        Schema::table('student_classes', function (Blueprint $table): void {
            $table->dropColumn(['kode_kelas', 'kapasitas', 'mdm_synced_at']);
        });

        Schema::table('subjects', function (Blueprint $table): void {
            $table->dropColumn(['kelompok', 'beban_jam', 'keterangan', 'mdm_synced_at']);
        });

        Schema::table('academic_years', function (Blueprint $table): void {
            $table->dropColumn('mdm_synced_at');
        });

        Schema::table('schools', function (Blueprint $table): void {
            $table->dropColumn('mdm_synced_at');
        });
    }
};
