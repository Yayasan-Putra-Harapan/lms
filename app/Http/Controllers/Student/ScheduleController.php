<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Services\Mdm\MdmMasterDataService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display the student's weekly class schedule sourced from MDM.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $studentId = $user->mdmStudentId();
        $activeYear = $this->mdm->getActiveAcademicYear();
        $studentClass = $this->mdm->getStudentClasses($studentId, $activeYear['id'] ?? null)->first();

        $dayOrder = [
            'senin' => 1,
            'selasa' => 2,
            'rabu' => 3,
            'kamis' => 4,
            'jumat' => 5,
            'sabtu' => 6,
            'minggu' => 7,
        ];

        $schedules = collect();
        if ($studentClass) {
            $schedules = $this->mdm->getClassSchedule((int) $studentClass['id'])
                ->sortBy(function (array $s) use ($dayOrder): string {
                    $order = $dayOrder[$s['hari']] ?? 99;

                    return sprintf('%02d-%s-%02d', $order, $s['jam_mulai'], $s['jam_ke'] ?? 0);
                })
                ->map(fn (array $s): array => [
                    'id' => (string) $s['id'],
                    'day' => $s['hari_label'],
                    'time' => "{$s['jam_mulai']} - {$s['jam_selesai']}",
                    'jam_ke' => $s['jam_ke'],
                    'subject' => $s['subject_name'],
                    'subject_code' => $s['subject_code'],
                    'teacher' => $s['teacher_name'],
                    'room' => $s['room_name'],
                ])
                ->values();
        }

        return Inertia::render('Student/Schedule/Index', [
            'hasEnrollment' => $studentClass !== null,
            'studentClass' => $studentClass ? [
                'id' => $studentClass['id'],
                'name' => $studentClass['name'],
                'school_name' => $studentClass['school_name'] ?? null,
            ] : null,
            'activeAcademicYear' => $activeYear ? [
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
            'schedules' => $schedules,
        ]);
    }
}
