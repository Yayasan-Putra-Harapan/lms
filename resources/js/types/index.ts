export type UserRole = 'yayasan_admin' | 'school_admin' | 'teacher' | 'student';

export interface School {
    id: number;
    kode_unit?: string;
    nama_unit: string;
    jenjang: string;
    kepala_sekolah?: string | null;
    is_aktif: boolean;
    total_siswa?: number;
    total_karyawan?: number;
    total_classes?: number;
}

export interface User {
    id: number;
    name: string;
    username?: string | null;
    email: string;
    role?: UserRole;
    available_roles?: UserRole[];
    identifier?: string | null;
    foto_url?: string | null;
    school_id?: number | null;
    school_name?: string | null;
    school?: School | null;
    avatar?: string | null;
    email_verified_at?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface AcademicYearInfo {
    nama: string;
    semester: string;
    kode?: string;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: User;
    };
    sso_url?: string;
    flash?: {
        success?: string | null;
        error?: string | null;
        info?: string | null;
        warning?: string | null;
    };
};
