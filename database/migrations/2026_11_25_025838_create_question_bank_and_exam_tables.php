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
        Schema::create('question_banks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained('subjects')->cascadeOnDelete();
            $table->foreignId('school_id')->constrained('schools')->cascadeOnDelete();
            $table->string('level', 20);
            $table->string('title');
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index(['teacher_id', 'subject_id']);
        });

        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_bank_id')->constrained('question_banks')->cascadeOnDelete();
            $table->string('type', 30); // multiple_choice, true_false, short_answer, essay
            $table->string('difficulty', 20)->default('medium'); // easy, medium, hard
            $table->longText('question_text');
            $table->string('media_path')->nullable();
            $table->unsignedSmallInteger('default_weight')->default(1);
            $table->json('accepted_answers')->nullable(); // For short_answer
            $table->boolean('case_sensitive')->default(false); // For short_answer
            $table->text('rubric')->nullable(); // For essay grading guidance
            $table->text('explanation')->nullable();
            $table->timestamps();

            $table->index(['question_bank_id', 'type', 'difficulty']);
        });

        Schema::create('question_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained('questions')->cascadeOnDelete();
            $table->text('option_text');
            $table->string('media_path')->nullable();
            $table->boolean('is_correct')->default(false);
            $table->unsignedSmallInteger('order')->default(1);
            $table->timestamps();
        });

        Schema::create('exams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_subject_teacher_id')->constrained('class_subject_teacher')->cascadeOnDelete();
            $table->foreignId('course_topic_id')->nullable()->constrained('course_topics')->nullOnDelete();
            $table->foreignId('academic_year_id')->nullable()->constrained('academic_years')->nullOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->string('category', 30)->default('quiz'); // quiz, uts, uas, practice
            $table->text('instructions')->nullable();
            $table->dateTime('start_at');
            $table->dateTime('end_at');
            $table->unsignedSmallInteger('duration_minutes')->default(60);
            $table->boolean('require_token')->default(false);
            $table->string('token', 10)->nullable();
            $table->boolean('shuffle_questions')->default(true);
            $table->boolean('shuffle_options')->default(true);
            $table->boolean('show_result_after_submit')->default(false);
            $table->string('status', 20)->default('draft'); // draft, published, closed
            $table->timestamps();

            $table->index(['class_subject_teacher_id', 'status']);
        });

        Schema::create('exam_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_id')->constrained('exams')->cascadeOnDelete();
            $table->foreignId('source_question_id')->nullable()->constrained('questions')->nullOnDelete();
            $table->string('type', 30);
            $table->longText('question_text');
            $table->string('media_path')->nullable();
            $table->json('options_snapshot')->nullable();
            $table->json('accepted_answers_snapshot')->nullable();
            $table->boolean('case_sensitive')->default(false);
            $table->text('rubric')->nullable();
            $table->unsignedSmallInteger('weight')->default(1);
            $table->unsignedSmallInteger('order')->default(1);
            $table->timestamps();
        });

        Schema::create('exam_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_id')->constrained('exams')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->dateTime('started_at');
            $table->dateTime('expires_at');
            $table->dateTime('submitted_at')->nullable();
            $table->string('status', 30)->default('in_progress'); // in_progress, submitted, needs_essay_grading, graded
            $table->decimal('auto_score', 6, 2)->nullable();
            $table->decimal('essay_score', 6, 2)->nullable();
            $table->decimal('final_score', 6, 2)->nullable();
            $table->json('question_order')->nullable();
            $table->timestamps();

            $table->unique(['exam_id', 'student_id']);
        });

        Schema::create('exam_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_attempt_id')->constrained('exam_attempts')->cascadeOnDelete();
            $table->foreignId('exam_question_id')->constrained('exam_questions')->cascadeOnDelete();
            $table->json('selected_option_ids')->nullable();
            $table->longText('answer_text')->nullable();
            $table->boolean('is_correct')->nullable();
            $table->decimal('score_earned', 6, 2)->default(0);
            $table->text('teacher_feedback')->nullable();
            $table->foreignId('graded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('graded_at')->nullable();
            $table->timestamps();

            $table->unique(['exam_attempt_id', 'exam_question_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('exam_answers');
        Schema::dropIfExists('exam_attempts');
        Schema::dropIfExists('exam_questions');
        Schema::dropIfExists('exams');
        Schema::dropIfExists('question_options');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('question_banks');
    }
};
