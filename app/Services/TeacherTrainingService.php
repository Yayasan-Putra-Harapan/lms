<?php

namespace App\Services;

use App\Models\TeacherTraining;
use App\Models\TeacherTrainingMaterialCompletion;
use App\Models\TeacherTrainingParticipant;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Support\Collection;

class TeacherTrainingService
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Resolve all target MDM teachers for a training (filtered optionally by a school unit).
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function resolveTargetTeachers(TeacherTraining $training, ?int $filterSchoolId = null): Collection
    {
        $allTeachers = $this->mdm->getTeachers()
            ->filter(fn (array $t): bool => (bool) ($t['is_aktif'] ?? true))
            ->values();

        if ($training->enrollment_mode === 'selected_teachers') {
            $selectedIds = $training->relationLoaded('participants')
                ? $training->participants->where('enrollment_type', 'manual')->pluck('teacher_id')->map(fn ($id) => (int) $id)->all()
                : $training->participants()->where('enrollment_type', 'manual')->pluck('teacher_id')->map(fn ($id) => (int) $id)->all();

            $target = $allTeachers->whereIn('id', $selectedIds)->values();
        } elseif ($training->target_all_units) {
            $target = $allTeachers;
        } else {
            $unitIds = $training->relationLoaded('units')
                ? $training->units->pluck('school_id')->map(fn ($id) => (int) $id)->all()
                : $training->units()->pluck('school_id')->map(fn ($id) => (int) $id)->all();

            $target = $allTeachers->whereIn('school_id', $unitIds)->values();
        }

        if ($filterSchoolId !== null) {
            $target = $target->where('school_id', $filterSchoolId)->values();
        }

        return $target->sortBy('name')->values();
    }

    /**
     * Check whether a teacher can access a training.
     */
    public function canTeacherAccess(TeacherTraining $training, int $teacherId, ?int $teacherSchoolId): bool
    {
        if ($teacherId <= 0) {
            return false;
        }

        if ($training->enrollment_mode === 'selected_teachers') {
            return $training->relationLoaded('participants')
                ? $training->participants->contains(fn (TeacherTrainingParticipant $p): bool => (int) $p->teacher_id === $teacherId && $p->enrollment_type === 'manual')
                : $training->participants()->where('teacher_id', $teacherId)->where('enrollment_type', 'manual')->exists();
        }

        if ($training->target_all_units) {
            return true;
        }

        if ($teacherSchoolId === null) {
            $teacherData = $this->mdm->findTeacher($teacherId);
            $teacherSchoolId = isset($teacherData['school_id']) ? (int) $teacherData['school_id'] : null;
        }

        if ($teacherSchoolId === null) {
            return false;
        }

        $unitIds = $training->relationLoaded('units')
            ? $training->units->pluck('school_id')->map(fn ($id) => (int) $id)->all()
            : $training->units()->pluck('school_id')->map(fn ($id) => (int) $id)->all();

        return in_array($teacherSchoolId, $unitIds, true);
    }

    /**
     * Ensure participant record exists and mark started_at on first access.
     */
    public function recordAccess(TeacherTraining $training, int $teacherId, ?int $schoolId): TeacherTrainingParticipant
    {
        $enrollmentType = $training->enrollment_mode === 'selected_teachers' ? 'manual' : 'auto';

        $participant = TeacherTrainingParticipant::firstOrCreate(
            [
                'teacher_training_id' => $training->id,
                'teacher_id' => $teacherId,
            ],
            [
                'school_id' => $schoolId,
                'enrollment_type' => $enrollmentType,
                'started_at' => now(),
                'progress_percent' => 0,
            ]
        );

        $dirty = false;
        if ($participant->started_at === null) {
            $participant->started_at = now();
            $dirty = true;
        }
        if ($participant->school_id === null && $schoolId !== null) {
            $participant->school_id = $schoolId;
            $dirty = true;
        }
        if ($dirty) {
            $participant->save();
        }

        return $participant;
    }

    /**
     * Recalculate teacher completion progress across published module materials.
     */
    public function recalculateProgress(TeacherTraining $training, int $teacherId, ?int $schoolId = null): int
    {
        $publishedMaterialIds = $training->materials()
            ->where('teacher_training_modules.is_published', true)
            ->pluck('teacher_training_materials.id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $totalMaterials = count($publishedMaterialIds);
        $completedCount = $totalMaterials > 0
            ? TeacherTrainingMaterialCompletion::query()
                ->where('teacher_training_id', $training->id)
                ->where('teacher_id', $teacherId)
                ->whereIn('teacher_training_material_id', $publishedMaterialIds)
                ->count()
            : 0;

        $percent = $totalMaterials > 0 ? (int) round(($completedCount / $totalMaterials) * 100) : 0;

        $participant = $this->recordAccess($training, $teacherId, $schoolId);
        $participant->progress_percent = $percent;
        $participant->completed_at = ($totalMaterials > 0 && $completedCount >= $totalMaterials)
            ? ($participant->completed_at ?? now())
            : null;
        $participant->save();

        return $percent;
    }

    /**
     * Recalculate progress for all existing participant rows when modules/materials change.
     */
    public function recalculateAllParticipants(TeacherTraining $training): void
    {
        $publishedMaterialIds = $training->materials()
            ->where('teacher_training_modules.is_published', true)
            ->pluck('teacher_training_materials.id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $totalMaterials = count($publishedMaterialIds);

        $completionsByTeacher = $totalMaterials > 0
            ? TeacherTrainingMaterialCompletion::query()
                ->where('teacher_training_id', $training->id)
                ->whereIn('teacher_training_material_id', $publishedMaterialIds)
                ->get()
                ->groupBy('teacher_id')
            : collect();

        $participants = $training->participants()->get();
        foreach ($participants as $participant) {
            $completedCount = $completionsByTeacher->get($participant->teacher_id, collect())->count();
            $percent = $totalMaterials > 0 ? (int) round(($completedCount / $totalMaterials) * 100) : 0;

            $participant->update([
                'progress_percent' => $percent,
                'completed_at' => ($totalMaterials > 0 && $completedCount >= $totalMaterials)
                    ? ($participant->completed_at ?? now())
                    : null,
            ]);
        }
    }
}
