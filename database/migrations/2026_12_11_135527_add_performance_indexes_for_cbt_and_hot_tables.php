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
        Schema::table('exam_attempts', function (Blueprint $table): void {
            if (! Schema::hasIndex('exam_attempts', 'exam_attempts_exam_status_idx')) {
                $table->index(['exam_id', 'status'], 'exam_attempts_exam_status_idx');
            }
            if (! Schema::hasIndex('exam_attempts', 'exam_attempts_student_status_idx')) {
                $table->index(['student_id', 'status'], 'exam_attempts_student_status_idx');
            }
        });

        Schema::table('exam_questions', function (Blueprint $table): void {
            if (! Schema::hasIndex('exam_questions', 'exam_questions_exam_order_idx')) {
                $table->index(['exam_id', 'order'], 'exam_questions_exam_order_idx');
            }
        });

        Schema::table('attendance_records', function (Blueprint $table): void {
            if (! Schema::hasIndex('attendance_records', 'attendance_records_student_idx')) {
                $table->index('student_id', 'attendance_records_student_idx');
            }
        });

        Schema::table('class_subject_teacher', function (Blueprint $table): void {
            if (! Schema::hasIndex('class_subject_teacher', 'cst_teacher_idx')) {
                $table->index('teacher_id', 'cst_teacher_idx');
            }
        });

        Schema::table('assignment_submissions', function (Blueprint $table): void {
            if (! Schema::hasIndex('assignment_submissions', 'assignment_submissions_student_status_idx')) {
                $table->index(['student_id', 'status'], 'assignment_submissions_student_status_idx');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('exam_attempts', function (Blueprint $table): void {
            if (Schema::hasIndex('exam_attempts', 'exam_attempts_exam_status_idx')) {
                $table->dropIndex('exam_attempts_exam_status_idx');
            }
            if (Schema::hasIndex('exam_attempts', 'exam_attempts_student_status_idx')) {
                $table->dropIndex('exam_attempts_student_status_idx');
            }
        });

        Schema::table('exam_questions', function (Blueprint $table): void {
            if (Schema::hasIndex('exam_questions', 'exam_questions_exam_order_idx')) {
                $table->dropIndex('exam_questions_exam_order_idx');
            }
        });

        Schema::table('attendance_records', function (Blueprint $table): void {
            if (Schema::hasIndex('attendance_records', 'attendance_records_student_idx')) {
                $table->dropIndex('attendance_records_student_idx');
            }
        });

        Schema::table('class_subject_teacher', function (Blueprint $table): void {
            if (Schema::hasIndex('class_subject_teacher', 'cst_teacher_idx')) {
                $table->dropIndex('cst_teacher_idx');
            }
        });

        Schema::table('assignment_submissions', function (Blueprint $table): void {
            if (Schema::hasIndex('assignment_submissions', 'assignment_submissions_student_status_idx')) {
                $table->dropIndex('assignment_submissions_student_status_idx');
            }
        });
    }
};
