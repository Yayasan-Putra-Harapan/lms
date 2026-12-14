<?php

namespace App\Http\Controllers\Teacher;

use App\Enums\AttendanceStatus;
use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\AttendanceRecord;
use App\Services\Mdm\MdmMasterDataService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    public function __construct(
        private readonly MdmMasterDataService $mdm,
    ) {}

    /**
     * Display the daily attendance input page for homeroom teachers.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $activeYear = $this->mdm->getActiveAcademicYear();
        $allClasses = $this->mdm->getClasses(null, $activeYear['id'] ?? null);

        $homeroomClass = $allClasses->firstWhere('homeroom_teacher_id', $teacherId);

        if (! $homeroomClass) {
            $schoolClasses = $allClasses->where('school_id', $user->school_id)->values();
            $studentsByClass = $this->mdm->getClassStudentsBatch($schoolClasses->pluck('id')->all());

            $allSchoolClasses = $schoolClasses
                ->map(fn (array $cls): array => [
                    'id' => $cls['id'],
                    'name' => $cls['name'],
                    'level' => $cls['level'],
                    'homeroom_teacher' => $cls['homeroom_teacher_name'] ?? 'Belum Ditentukan',
                    'students_count' => $studentsByClass->get($cls['id'], collect())->count(),
                ])
                ->values();

            return Inertia::render('Teacher/Attendance/Index', [
                'isHomeroomTeacher' => false,
                'homeroomClass' => null,
                'schoolClasses' => $allSchoolClasses,
                'activeAcademicYear' => $activeYear ? [
                    'id' => $activeYear['id'],
                    'nama' => $activeYear['nama'],
                    'semester' => $activeYear['semester'],
                ] : null,
            ]);
        }

        $month = $request->query('month') ? (int) $request->query('month') : (int) Carbon::today()->format('n');
        $year = $request->query('year') ? (int) $request->query('year') : (int) Carbon::today()->format('Y');

        $calendarDate = Carbon::createFromDate($year, $month, 1);
        $daysInMonth = $calendarDate->daysInMonth;
        $startOfMonth = $calendarDate->copy()->startOfMonth()->toDateString();
        $endOfMonth = $calendarDate->copy()->endOfMonth()->toDateString();

        $monthlyAttendances = Attendance::with('records')
            ->where('student_class_id', $homeroomClass['id'])
            ->whereBetween('date', [$startOfMonth, $endOfMonth])
            ->get()
            ->keyBy(fn (Attendance $a) => $a->date->toDateString());

        $calendarDays = [];
        for ($day = 1; $day <= $daysInMonth; $day++) {
            $currentDayCarbon = Carbon::createFromDate($year, $month, $day);
            $dateString = $currentDayCarbon->toDateString();
            $att = $monthlyAttendances->get($dateString);

            $dayData = [
                'date' => $dateString,
                'day' => $day,
                'day_of_week' => (int) $currentDayCarbon->format('N'),
                'is_today' => $dateString === Carbon::today()->toDateString(),
                'is_sunday' => $currentDayCarbon->isSunday(),
                'is_recorded' => ! is_null($att),
                'session_id' => $att?->id,
                'attendance_rate' => null,
                'present' => 0,
                'sick' => 0,
                'permit' => 0,
                'absent' => 0,
                'total' => 0,
            ];

            if ($att) {
                $total = $att->records->count();
                $present = $att->records->where('status', AttendanceStatus::Present)->count();
                $sick = $att->records->where('status', AttendanceStatus::Sick)->count();
                $permit = $att->records->where('status', AttendanceStatus::Permit)->count();
                $absent = $att->records->where('status', AttendanceStatus::Absent)->count();

                $dayData['total'] = $total;
                $dayData['present'] = $present;
                $dayData['sick'] = $sick;
                $dayData['permit'] = $permit;
                $dayData['absent'] = $absent;
                $dayData['attendance_rate'] = $total > 0 ? (int) round(($present / $total) * 100) : 0;
            }

            $calendarDays[] = $dayData;
        }

        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');
        $perPage = (int) $request->query('per_page', 10);
        if (! in_array($perPage, [5, 10, 25, 50], true)) {
            $perPage = 10;
        }

        $attendancesQuery = Attendance::with('records')
            ->where('student_class_id', $homeroomClass['id'])
            ->when($startDate, fn ($q) => $q->whereDate('date', '>=', $startDate))
            ->when($endDate, fn ($q) => $q->whereDate('date', '<=', $endDate))
            ->orderByDesc('date');

        $paginatedAttendances = $attendancesQuery->paginate($perPage)->withQueryString();

        $paginatedAttendances->through(function (Attendance $att) {
            $total = $att->records->count();
            $present = $att->records->where('status', AttendanceStatus::Present)->count();
            $sick = $att->records->where('status', AttendanceStatus::Sick)->count();
            $permit = $att->records->where('status', AttendanceStatus::Permit)->count();
            $absent = $att->records->where('status', AttendanceStatus::Absent)->count();

            return [
                'id' => $att->id,
                'date' => $att->date->toDateString(),
                'formatted_date' => Carbon::parse($att->date)->translatedFormat('d M Y'),
                'total' => $total,
                'present' => $present,
                'sick' => $sick,
                'permit' => $permit,
                'absent' => $absent,
                'attendance_rate' => $total > 0 ? (int) round(($present / $total) * 100) : 0,
                'notes' => $att->notes,
            ];
        });

        $totalSessions = Attendance::where('student_class_id', $homeroomClass['id'])->count();

        $allClassRecords = AttendanceRecord::query()
            ->join('attendances', 'attendance_records.attendance_id', '=', 'attendances.id')
            ->where('attendances.student_class_id', $homeroomClass['id'])
            ->selectRaw('COUNT(*) as total_records, SUM(CASE WHEN attendance_records.status = ? THEN 1 ELSE 0 END) as present_count', [AttendanceStatus::Present->value])
            ->first();

        $averageRate = ($allClassRecords && $allClassRecords->total_records > 0)
            ? (int) round(($allClassRecords->present_count / $allClassRecords->total_records) * 100)
            : null;

        $studentsCount = $this->mdm->getClassStudents($homeroomClass['id'])->count();

        return Inertia::render('Teacher/Attendance/Index', [
            'isHomeroomTeacher' => true,
            'homeroomClass' => [
                'id' => $homeroomClass['id'],
                'name' => $homeroomClass['name'],
                'level' => $homeroomClass['level'],
                'school_name' => $homeroomClass['school_name'],
                'students_count' => $studentsCount,
            ],
            'calendar' => [
                'month' => $month,
                'year' => $year,
                'month_name' => $calendarDate->translatedFormat('F Y'),
                'prev_month' => $calendarDate->copy()->subMonth()->format('n'),
                'prev_year' => $calendarDate->copy()->subMonth()->format('Y'),
                'next_month' => $calendarDate->copy()->addMonth()->format('n'),
                'next_year' => $calendarDate->copy()->addMonth()->format('Y'),
                'days' => $calendarDays,
            ],
            'recentAttendances' => $paginatedAttendances,
            'filters' => [
                'start_date' => $startDate ?? '',
                'end_date' => $endDate ?? '',
                'per_page' => $perPage,
            ],
            'classStats' => [
                'total_sessions' => $totalSessions,
                'total_students' => $studentsCount,
                'average_attendance_rate' => $averageRate,
            ],
            'activeAcademicYear' => $activeYear ? [
                'id' => $activeYear['id'],
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }

    /**
     * Display the dedicated attendance management (input/edit) page for a specific date.
     */
    public function manage(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();
        $activeYear = $this->mdm->getActiveAcademicYear();

        $homeroomClass = $this->mdm->getClasses()->firstWhere('homeroom_teacher_id', $teacherId);

        if (! $homeroomClass) {
            return redirect()->route('teacher.attendance.index')
                ->with('error', 'Anda tidak memiliki hak akses mencatat presensi.');
        }

        $selectedDate = $request->query('date', Carbon::today()->toDateString());
        $students = $this->mdm->getClassStudents($homeroomClass['id'])->sortBy('name')->values();

        $existingAttendance = Attendance::with('records')
            ->where('student_class_id', $homeroomClass['id'])
            ->where('date', $selectedDate)
            ->first();

        $existingRecordsMap = [];
        if ($existingAttendance) {
            foreach ($existingAttendance->records as $rec) {
                $statusValue = $rec->status instanceof AttendanceStatus ? $rec->status->value : $rec->status;
                $existingRecordsMap[$rec->student_id] = [
                    'status' => $statusValue,
                    'notes' => $rec->notes ?? '',
                ];
            }
        }

        $studentList = $students->map(function (array $student) use ($existingRecordsMap) {
            $existing = $existingRecordsMap[$student['id']] ?? null;

            return [
                'student_id' => $student['id'],
                'name' => $student['name'],
                'nisn' => $student['identifier'] ?? '-',
                'status' => $existing['status'] ?? AttendanceStatus::Present->value,
                'notes' => $existing['notes'] ?? '',
            ];
        });

        $formattedDate = Carbon::parse($selectedDate)->translatedFormat('l, d F Y');

        return Inertia::render('Teacher/Attendance/Manage', [
            'homeroomClass' => [
                'id' => $homeroomClass['id'],
                'name' => $homeroomClass['name'],
                'level' => $homeroomClass['level'],
                'school_name' => $homeroomClass['school_name'],
                'students_count' => $students->count(),
            ],
            'selectedDate' => $selectedDate,
            'formattedDate' => $formattedDate,
            'isToday' => $selectedDate === Carbon::today()->toDateString(),
            'isSaved' => ! is_null($existingAttendance),
            'attendanceNotes' => $existingAttendance?->notes ?? '',
            'students' => $studentList,
            'activeAcademicYear' => $activeYear ? [
                'id' => $activeYear['id'],
                'nama' => $activeYear['nama'],
                'semester' => $activeYear['semester'],
            ] : null,
        ]);
    }

    /**
     * Store or update the daily attendance for the teacher's homeroom class.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $teacherId = $user->mdmTeacherId();

        $validated = $request->validate([
            'student_class_id' => ['required', 'integer'],
            'date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
            'records' => ['required', 'array', 'min:1'],
            'records.*.student_id' => ['required', 'integer'],
            'records.*.status' => ['required', 'in:present,sick,permit,absent'],
            'records.*.notes' => ['nullable', 'string', 'max:255'],
        ], [
            'records.required' => 'Daftar presensi siswa tidak boleh kosong.',
            'records.*.status.in' => 'Status kehadiran tidak valid.',
        ]);

        $homeroomClass = $this->mdm->findClass((int) $validated['student_class_id']);

        if (! $homeroomClass || (int) $homeroomClass['homeroom_teacher_id'] !== $teacherId) {
            abort(403, 'Anda hanya memiliki wewenang mencatat presensi untuk kelas yang Anda bina sebagai Wali Kelas.');
        }

        $activeYear = $this->mdm->getActiveAcademicYear();
        if (! $activeYear) {
            return back()->with('error', 'Tidak ada tahun ajaran aktif yang terkonfigurasi.');
        }

        DB::transaction(function () use ($validated, $homeroomClass, $activeYear, $teacherId) {
            $attendance = Attendance::updateOrCreate(
                [
                    'student_class_id' => $homeroomClass['id'],
                    'date' => $validated['date'],
                ],
                [
                    'academic_year_id' => $activeYear['id'],
                    'homeroom_teacher_id' => $teacherId,
                    'notes' => $validated['notes'] ?? null,
                ]
            );

            foreach ($validated['records'] as $record) {
                AttendanceRecord::updateOrCreate(
                    [
                        'attendance_id' => $attendance->id,
                        'student_id' => $record['student_id'],
                    ],
                    [
                        'status' => $record['status'],
                        'notes' => $record['notes'] ?? null,
                    ]
                );
            }
        });

        $formattedDate = Carbon::parse($validated['date'])->translatedFormat('d F Y');

        return redirect()->route('teacher.attendance.index')
            ->with('success', "Presensi harian {$homeroomClass['name']} tanggal {$formattedDate} berhasil disimpan.");
    }
}
