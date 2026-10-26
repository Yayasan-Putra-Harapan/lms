export type UserRole = 'yayasan_admin' | 'school_admin' | 'teacher' | 'student';

export interface User {
    id: number;
    name: string;
    email: string;
    role?: UserRole;
    school_id?: number | null;
    school_name?: string | null;
    avatar?: string | null;
    email_verified_at?: string | null;
    created_at?: string;
    updated_at?: string;
}

export interface School {
    id: number;
    name: string;
    level: 'PG' | 'TK' | 'SD' | 'SMP' | 'SMA' | 'Boarding';
    is_active: boolean;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: User;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
        info?: string | null;
        warning?: string | null;
    };
};
