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
        // 1. Sesi Pertemuan / Topik Pembelajaran per Rombel-Mapel
        Schema::create('course_topics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_subject_teacher_id')->constrained('class_subject_teacher')->cascadeOnDelete();
            $table->string('title');
            $table->unsignedSmallInteger('order')->default(1);
            $table->date('date')->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        // 2. Materi Pembelajaran (File, Link Luar, atau Teks Catatan)
        Schema::create('learning_materials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_topic_id')->constrained('course_topics')->cascadeOnDelete();
            $table->string('title');
            $table->enum('type', ['file', 'link', 'text'])->default('file');
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->unsignedBigInteger('file_size')->nullable();
            $table->string('link_url')->nullable();
            $table->longText('content')->nullable();
            $table->timestamps();
        });

        // 3. Penugasan Siswa
        Schema::create('assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_topic_id')->constrained('course_topics')->cascadeOnDelete();
            $table->string('title');
            $table->text('instructions')->nullable();
            $table->dateTime('due_date');
            $table->unsignedSmallInteger('max_score')->default(100);
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->boolean('allow_late_submission')->default(true);
            $table->timestamps();
        });

        // 4. Pengumpulan & Penilaian Tugas Siswa
        Schema::create('assignment_submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('assignment_id')->constrained('assignments')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->unsignedBigInteger('file_size')->nullable();
            $table->text('student_notes')->nullable();
            $table->dateTime('submitted_at');
            $table->enum('status', ['submitted', 'late', 'graded'])->default('submitted');
            $table->unsignedSmallInteger('score')->nullable();
            $table->text('feedback')->nullable();
            $table->dateTime('graded_at')->nullable();
            $table->foreignId('graded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['assignment_id', 'student_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('assignment_submissions');
        Schema::dropIfExists('assignments');
        Schema::dropIfExists('learning_materials');
        Schema::dropIfExists('course_topics');
    }
};
