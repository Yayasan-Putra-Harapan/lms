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
        Schema::create('teacher_trainings', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('category', 30)->default('pelatihan'); // pelatihan, evaluasi, seleksi
            $table->foreignId('created_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('owner_scope', 20)->default('yayasan'); // yayasan, unit
            $table->unsignedBigInteger('owner_school_id')->nullable();
            $table->unsignedBigInteger('academic_year_id')->nullable();
            $table->boolean('target_all_units')->default(false);
            $table->string('enrollment_mode', 20)->default('all_in_target'); // all_in_target, selected_teachers
            $table->dateTime('start_at')->nullable();
            $table->dateTime('end_at')->nullable();
            $table->string('status', 20)->default('draft'); // draft, published, closed
            $table->timestamps();

            $table->index(['status', 'owner_scope'], 'tt_status_scope_idx');
            $table->index('owner_school_id', 'tt_owner_school_idx');
            $table->index('academic_year_id', 'tt_academic_year_idx');
        });

        Schema::create('teacher_training_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_training_id')->constrained('teacher_trainings')->cascadeOnDelete();
            $table->unsignedBigInteger('school_id');
            $table->timestamps();

            $table->unique(['teacher_training_id', 'school_id'], 'tt_units_unique');
            $table->index('school_id', 'tt_units_school_idx');
        });

        Schema::create('teacher_training_modules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_training_id')->constrained('teacher_trainings')->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->unsignedSmallInteger('order')->default(1);
            $table->boolean('is_published')->default(true);
            $table->timestamps();

            $table->index(['teacher_training_id', 'order'], 'tt_modules_order_idx');
        });

        Schema::create('teacher_training_materials', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('teacher_training_module_id');
            $table->foreign('teacher_training_module_id', 'tt_mat_module_fk')
                ->references('id')
                ->on('teacher_training_modules')
                ->cascadeOnDelete();
            $table->string('title');
            $table->string('type', 20)->default('file'); // file, link, text
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->unsignedBigInteger('file_size')->nullable();
            $table->string('link_url', 500)->nullable();
            $table->longText('content')->nullable();
            $table->unsignedSmallInteger('order')->default(1);
            $table->timestamps();

            $table->index(['teacher_training_module_id', 'order'], 'tt_materials_order_idx');
        });

        Schema::create('teacher_training_participants', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('teacher_training_id');
            $table->foreign('teacher_training_id', 'tt_part_training_fk')
                ->references('id')
                ->on('teacher_trainings')
                ->cascadeOnDelete();
            $table->unsignedBigInteger('teacher_id');
            $table->unsignedBigInteger('school_id')->nullable();
            $table->string('enrollment_type', 20)->default('auto'); // auto, manual
            $table->dateTime('started_at')->nullable();
            $table->dateTime('completed_at')->nullable();
            $table->unsignedTinyInteger('progress_percent')->default(0);
            $table->timestamps();

            $table->unique(['teacher_training_id', 'teacher_id'], 'tt_participants_unique');
            $table->index(['teacher_id', 'completed_at'], 'tt_participants_teacher_idx');
            $table->index('school_id', 'tt_participants_school_idx');
        });

        Schema::create('teacher_training_material_completions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('teacher_training_id');
            $table->foreign('teacher_training_id', 'tt_mat_comp_training_fk')
                ->references('id')
                ->on('teacher_trainings')
                ->cascadeOnDelete();
            $table->unsignedBigInteger('teacher_training_material_id');
            $table->foreign('teacher_training_material_id', 'tt_mat_comp_material_fk')
                ->references('id')
                ->on('teacher_training_materials')
                ->cascadeOnDelete();
            $table->unsignedBigInteger('teacher_id');
            $table->dateTime('completed_at');
            $table->timestamps();

            $table->unique(['teacher_training_material_id', 'teacher_id'], 'tt_mat_comp_unique');
            $table->index(['teacher_training_id', 'teacher_id'], 'tt_mat_comp_lookup_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('teacher_training_material_completions');
        Schema::dropIfExists('teacher_training_participants');
        Schema::dropIfExists('teacher_training_materials');
        Schema::dropIfExists('teacher_training_modules');
        Schema::dropIfExists('teacher_training_units');
        Schema::dropIfExists('teacher_trainings');
    }
};
