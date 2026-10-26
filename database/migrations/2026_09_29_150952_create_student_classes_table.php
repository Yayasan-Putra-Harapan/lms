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
        Schema::create('student_classes', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('mdm_id')->nullable()->unique();
            $table->foreignId('school_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->cascadeOnDelete();
            // We use standard unsignedBigInteger here because users table foreign key is defined later
            $table->unsignedBigInteger('homeroom_teacher_id')->nullable();
            $table->string('name');
            $table->string('level')->nullable();
            $table->timestamps();
            
            // Note: foreign key for homeroom_teacher_id should be added after users table is migrated
            // We will define it manually here assuming users table already exists.
            $table->foreign('homeroom_teacher_id')->references('id')->on('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_classes');
    }
};
