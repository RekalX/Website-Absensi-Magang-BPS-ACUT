export type UserRole = 'mentor' | 'pembimbing' | 'peserta' | 'admin' | 'superadmin';
export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type User = {
    id: number;
    name: string;
    username: string;
    email: string;
    nik?: string | null;
    nip?: string | null;
    phone?: string | null;
    role: UserRole;
    account_status: AccountStatus;
    avatar?: string | null;
    [key: string]: unknown;
};

export type Auth = {
    user: User | null;
};
