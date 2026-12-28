<?php

namespace App\Models;

use App\Enums\TrainingCategory;
use App\Enums\TrainingStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class TeacherTraining extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'category',
        'created_by_user_id',
        'owner_scope',
        'owner_school_id',
        'academic_year_id',
        'target_all_units',
        'enrollment_mode',
        'start_at',
        'end_at',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'category' => TrainingCategory::class,
            'status' => TrainingStatus::class,
            'owner_school_id' => 'integer',
            'academic_year_id' => 'integer',
            'target_all_units' => 'boolean',
            'start_at' => 'datetime',
            'end_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function units(): HasMany
    {
        return $this->hasMany(TeacherTrainingUnit::class);
    }

    public function modules(): HasMany
    {
        return $this->hasMany(TeacherTrainingModule::class)->orderBy('order')->orderBy('id');
    }

    public function materials(): HasManyThrough
    {
        return $this->hasManyThrough(
            TeacherTrainingMaterial::class,
            TeacherTrainingModule::class,
            'teacher_training_id',
            'teacher_training_module_id'
        );
    }

    public function participants(): HasMany
    {
        return $this->hasMany(TeacherTrainingParticipant::class);
    }

    public function materialCompletions(): HasMany
    {
        return $this->hasMany(TeacherTrainingMaterialCompletion::class);
    }

    public function canBeManagedBy(User $user): bool
    {
        if ($user->isYayasanAdmin()) {
            return true;
        }

        if ($user->isSchoolAdmin()) {
            return $this->owner_scope === 'unit'
                && $user->school_id !== null
                && (int) $this->owner_school_id === (int) $user->school_id;
        }

        return false;
    }

    public function canBeViewedByAdmin(User $user): bool
    {
        if ($user->isYayasanAdmin()) {
            return true;
        }

        if (! $user->isSchoolAdmin() || $user->school_id === null) {
            return false;
        }

        $schoolId = (int) $user->school_id;

        if ($this->owner_scope === 'unit' && (int) $this->owner_school_id === $schoolId) {
            return true;
        }

        if ($this->target_all_units) {
            return true;
        }

        $unitIds = $this->relationLoaded('units')
            ? $this->units->pluck('school_id')->map(fn ($id) => (int) $id)->all()
            : $this->units()->pluck('school_id')->map(fn ($id) => (int) $id)->all();

        return in_array($schoolId, $unitIds, true);
    }
}
