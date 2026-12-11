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
        // 1. Lepas seluruh foreign key fisik yang mengarah ke tabel replika master / users
        $foreignKeys = [
            'users' => ['school_id'],
            'class_subject_teacher' => ['student_class_id', 'subject_id', 'teacher_id'],
            'attendances' => ['student_class_id', 'academic_year_id', 'homeroom_teacher_id'],
            'attendance_records' => ['student_id'],
            'assignment_submissions' => ['student_id', 'graded_by'],
            'assignment_completions' => ['student_id'],
            'question_banks' => ['teacher_id', 'subject_id', 'school_id'],
            'exams' => ['academic_year_id', 'created_by'],
            'exam_attempts' => ['student_id'],
            'exam_answers' => ['graded_by'],
        ];

        foreach ($foreignKeys as $tableName => $columns) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            foreach ($columns as $column) {
                if (! Schema::hasColumn($tableName, $column)) {
                    continue;
                }

                try {
                    Schema::table($tableName, function (Blueprint $table) use ($column): void {
                        $table->dropForeign([$column]);
                    });
                } catch (Throwable) {
                    // Ignore if constraint already dropped or SQLite in-memory
                }
            }
        }

        // 2. Hapus tabel-tabel replika master data & log sinkronisasi MDM
        $tablesToDrop = [
            'mdm_sync_logs',
            'student_profiles',
            'teacher_profiles',
            'parent_profiles',
            'class_student',
            'student_classes',
            'subjects',
            'academic_years',
            'schools',
        ];

        foreach ($tablesToDrop as $tableName) {
            Schema::dropIfExists($tableName);
        }

        // 3. Bersihkan kolom sync lama pada tabel users
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table): void {
                $cols = array_filter(['mdm_id', 'mdm_synced_at'], fn (string $c): bool => Schema::hasColumn('users', $c));
                if ($cols !== []) {
                    if (in_array('mdm_id', $cols, true)) {
                        try {
                            $table->dropUnique(['mdm_id']);
                        } catch (Throwable) {
                        }
                    }
                    $table->dropColumn($cols);
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Intentional one-way migration toward API-backed MDM master data.
    }
};
