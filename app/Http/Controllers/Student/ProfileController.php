<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Services\Mdm\MdmMasterDataService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ProfileController extends Controller
{
    public function __construct(public MdmMasterDataService $mdm) {}

    /**
     * Display the student profile page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $studentId = $user->mdmStudentId();

        $student = $studentId ? $this->mdm->findStudent($studentId) : null;
        $activeAcademicYear = $this->mdm->getActiveAcademicYear();
        $studentClass = $studentId
            ? $this->mdm->getStudentClasses($studentId, $activeAcademicYear['id'] ?? null)->first()
            : null;

        $unit = $this->mdm->findUnit($studentClass['school_id'] ?? $student['school_id'] ?? $user->school_id);
        $homeroomTeacher = ($studentClass && ! empty($studentClass['homeroom_teacher_id']))
            ? $this->mdm->findTeacher((int) $studentClass['homeroom_teacher_id'])
            : null;

        return Inertia::render('Student/Profile/Index', [
            'profile' => [
                'name' => $student['name'] ?? $user->name,
                'nickname' => $student['nickname'] ?? null,
                'username' => $user->username,
                'email' => $student['email'] ?? $user->email,
                'nisn' => $student['nisn'] ?? $user->identifier,
                'nis' => $student['nis'] ?? null,
                'gender' => $this->formatGender($student['gender'] ?? null),
                'birth_place' => $student['birth_place'] ?? null,
                'birth_date' => $this->formatBirthDate($student['birth_date'] ?? null),
                'religion' => $student['religion'] ?? null,
                'phone' => $student['phone'] ?? null,
                'address' => $student['address'] ?? null,
                'angkatan' => $student['angkatan'] ?? null,
                'status' => $student['status'] ?? ($user->is_aktif ? 'aktif' : 'nonaktif'),
                'foto_url' => $student['foto_url'] ?? $user->foto_url,
                'school_name' => $unit['nama_unit'] ?? $student['school_name'] ?? null,
                'school_level' => $unit['jenjang'] ?? null,
                'class_name' => $studentClass['name'] ?? null,
                'grade_level' => $studentClass['level'] ?? $studentClass['grade_level'] ?? null,
                'homeroom_teacher' => $homeroomTeacher['name'] ?? $studentClass['homeroom_teacher_name'] ?? null,
            ],
            'academicYear' => $activeAcademicYear ? [
                'nama' => $activeAcademicYear['nama'] ?? $activeAcademicYear['name'] ?? '-',
                'semester' => $activeAcademicYear['semester'] ?? '-',
            ] : null,
        ]);
    }

    private function formatGender(?string $gender): ?string
    {
        if (! $gender) {
            return null;
        }

        return match (strtoupper(trim($gender))) {
            'L', 'LAKI-LAKI' => 'Laki-laki',
            'P', 'PEREMPUAN' => 'Perempuan',
            default => $gender,
        };
    }

    private function formatBirthDate(?string $date): ?string
    {
        if (! $date) {
            return null;
        }

        try {
            return Carbon::parse($date)->locale('id')->translatedFormat('d F Y');
        } catch (Throwable) {
            return $date;
        }
    }
}
