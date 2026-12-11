<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class Exam extends Model
{
    use HasFactory;

    protected $fillable = [
        'class_subject_teacher_id',
        'course_topic_id',
        'academic_year_id',
        'created_by',
        'title',
        'category',
        'instructions',
        'start_at',
        'end_at',
        'duration_minutes',
        'require_token',
        'token',
        'shuffle_questions',
        'shuffle_options',
        'show_result_after_submit',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'start_at' => 'datetime',
            'end_at' => 'datetime',
            'duration_minutes' => 'integer',
            'require_token' => 'boolean',
            'shuffle_questions' => 'boolean',
            'shuffle_options' => 'boolean',
            'show_result_after_submit' => 'boolean',
        ];
    }

    public function classSubjectTeacher(): BelongsTo
    {
        return $this->belongsTo(ClassSubjectTeacher::class);
    }

    public function courseTopic(): BelongsTo
    {
        return $this->belongsTo(CourseTopic::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function questions(): HasMany
    {
        return $this->hasMany(ExamQuestion::class)->orderBy('order');
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(ExamAttempt::class);
    }

    public static function questionsCacheKey(int $examId): string
    {
        return "exam:{$examId}:questions";
    }

    /**
     * Get cached exam questions keyed by ID for fast CBT delivery.
     *
     * @return Collection<int, ExamQuestion>
     */
    public function cachedQuestions(): Collection
    {
        return Cache::remember(
            self::questionsCacheKey($this->id),
            now()->addHours(6),
            fn (): Collection => $this->questions()->get()->keyBy('id')
        );
    }

    public static function clearQuestionsCache(int $examId): void
    {
        Cache::forget(self::questionsCacheKey($examId));
    }
}
