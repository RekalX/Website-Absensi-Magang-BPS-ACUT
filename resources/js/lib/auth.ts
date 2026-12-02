import type { User } from '@/types/auth';

export interface MockAccount extends User {
    password: string;
    rejection_reason?: string | null;
}

export interface SavedPesertaAccount {
    id: string;
    namaPeserta: string;
    usernameAkun: string;
    passwordAkun: string;
    nimNisn?: string;
    instansi?: string;
    jurusanProdi?: string;
    nomorHpPeserta?: string;
}

const SESSION_STORAGE_KEY = 'simagang_bps1108_user';
export const PESERTA_STORAGE_KEY = 'simagang_bps_acut_peserta_v4';

export const MOCK_ACCOUNTS: MockAccount[] = [
    {
        id: 1,
        name: 'Iqbal Firdaus, SST, M.App.Ec, M.Si.',
        username: 'superadmin.bps',
        email: 'iqbal.ipds1111@gmail.com',
        nik: '1108011505780001',
        nip: '197805152002121002',
        phone: '08116701108',
        role: 'superadmin',
        account_status: 'approved',
        password: 'bps123',
    },
    {
        id: 2,
        name: 'Gestyan Ramadhan, S.Tr.Stat.',
        username: 'admin.bps',
        email: 'gestyan.ipds111@gmail.com',
        nik: '1108024809880002',
        nip: '198809082010122001',
        phone: '08126901108',
        role: 'admin',
        account_status: 'approved',
        password: 'bps123',
    },
    {
        id: 3,
        name: 'Asreykhal Faishin',
        username: 'rekal.magang',
        email: 'asreykhalracer@gmail.com',
        nik: '1108041203040003',
        nip: null,
        phone: '085277881108',
        role: 'peserta',
        account_status: 'approved',
        password: 'bps123',
    },
    {
        id: 4,
        name: 'Siti Aminah Zuhra',
        username: 'siti.pending',
        email: 'siti.aminah@mhs.pnl.ac.id',
        nik: '1108052208040004',
        nip: null,
        phone: '082361112233',
        role: 'peserta',
        account_status: 'pending',
        password: 'bps123',
    },
    {
        id: 5,
        name: 'Farhan Maulana',
        username: 'farhan.rejected',
        email: 'farhan.maulana@mhs.unsyiah.ac.id',
        nik: '1108061901040005',
        nip: null,
        phone: '085360009988',
        role: 'peserta',
        account_status: 'rejected',
        rejection_reason:
            'Surat pengantar resmi dari kampus belum terlampir pada berkas pendaftaran.',
        password: 'bps123',
    },
];

export function getSavedSessionUser(): User | null {
    try {
        const persistentRaw =
            typeof localStorage !== 'undefined'
                ? localStorage.getItem(SESSION_STORAGE_KEY)
                : null;
        const sessionRaw =
            typeof sessionStorage !== 'undefined'
                ? sessionStorage.getItem(SESSION_STORAGE_KEY)
                : null;
        const raw = persistentRaw ?? sessionRaw;
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw) as User;
        const fresh = MOCK_ACCOUNTS.find(
            (acc) => acc.id === parsed.id || acc.role === parsed.role,
        );
        if (
            fresh &&
            (parsed.role === 'superadmin' || parsed.role === 'admin') &&
            (fresh.name !== parsed.name ||
                fresh.username !== parsed.username ||
                fresh.email !== parsed.email)
        ) {
            const { password: _, ...safeUser } = fresh;
            saveSessionUser(safeUser, Boolean(persistentRaw));
            return safeUser;
        }
        return parsed;
    } catch {
        return null;
    }
}

export function saveSessionUser(user: User, remember = true): void {
    const serialized = JSON.stringify(user);
    if (remember && typeof localStorage !== 'undefined') {
        localStorage.setItem(SESSION_STORAGE_KEY, serialized);
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
        return;
    }
    if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(SESSION_STORAGE_KEY);
        }
        return;
    }
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SESSION_STORAGE_KEY, serialized);
    }
}

export function clearSessionUser(): void {
    if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
}

function getRegisteredPesertaAccounts(): MockAccount[] {
    if (typeof localStorage === 'undefined') {
        return [];
    }
    try {
        const raw = localStorage.getItem(PESERTA_STORAGE_KEY);
        if (!raw) {
            return [];
        }
        const parsed = JSON.parse(raw) as SavedPesertaAccount[];
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed
            .filter(
                (item) =>
                    Boolean(item?.usernameAkun?.trim()) &&
                    Boolean(item?.passwordAkun),
            )
            .map((item, index) => {
                const username = item.usernameAkun.trim();
                return {
                    id: 1000 + index,
                    name: item.namaPeserta.trim() || username,
                    username,
                    email: `${username.toLowerCase()}@peserta.simagang.bps.go.id`,
                    nik: item.nimNisn ?? null,
                    nip: null,
                    phone: item.nomorHpPeserta ?? null,
                    role: 'peserta' as const,
                    account_status: 'approved' as const,
                    instansi: item.instansi ?? null,
                    jurusanProdi: item.jurusanProdi ?? null,
                    password: item.passwordAkun,
                };
            });
    } catch {
        return [];
    }
}

export function authenticateFrontendUser(
    identifier: string,
    password: string,
    remember = true,
):
    | { ok: true; user: User }
    | { ok: false; field: 'identifier' | 'password'; message: string } {
    const trimmedId = identifier.trim();

    if (!trimmedId) {
        return {
            ok: false,
            field: 'identifier',
            message: 'Email atau username wajib diisi.',
        };
    }

    if (!password) {
        return {
            ok: false,
            field: 'password',
            message: 'Kata sandi wajib diisi.',
        };
    }

    const candidateAccounts = [
        ...MOCK_ACCOUNTS,
        ...getRegisteredPesertaAccounts(),
    ];

    const found = candidateAccounts.find(
        (acc) =>
            acc.username.toLowerCase() === trimmedId.toLowerCase() ||
            acc.email.toLowerCase() === trimmedId.toLowerCase(),
    );

    if (!found || found.password !== password) {
        return {
            ok: false,
            field: 'identifier',
            message:
                'Kredensial yang Anda masukkan tidak sesuai dengan data sistem.',
        };
    }

    if (found.role === 'admin' || found.role === 'superadmin') {
        return {
            ok: false,
            field: 'identifier',
            message:
                'Akun Admin dan Superadmin hanya dapat masuk melalui tombol Masuk dengan Google.',
        };
    }

    if (found.account_status === 'pending') {
        return {
            ok: false,
            field: 'identifier',
            message:
                'Akun Anda berstatus PENDING dan sedang menunggu verifikasi serta persetujuan Mentor Magang BPS Kabupaten Aceh Utara.',
        };
    }

    if (found.account_status === 'rejected') {
        const reason = found.rejection_reason
            ? ` Alasan: ${found.rejection_reason}`
            : '';
        return {
            ok: false,
            field: 'identifier',
            message: `Pendaftaran akun Anda berstatus REJECTED (Ditolak).${reason}`,
        };
    }

    if (found.account_status === 'suspended') {
        return {
            ok: false,
            field: 'identifier',
            message:
                'Akun Anda telah dinonaktifkan (SUSPENDED) oleh Mentor Magang.',
        };
    }

    const { password: _, ...safeUser } = found;
    saveSessionUser(safeUser, remember);

    return {
        ok: true,
        user: safeUser,
    };
}

const EMPLOYEE_ROLES: User['role'][] = [
    'mentor',
    'pembimbing',
    'admin',
    'superadmin',
];

export function authenticateWithGoogle(
    email?: string,
): { ok: true; user: User } | { ok: false; message: string } {
    const targetEmail = email?.trim().toLowerCase();

    const matched = targetEmail
        ? MOCK_ACCOUNTS.find(
              (acc) =>
                  acc.email.toLowerCase() === targetEmail ||
                  acc.username.toLowerCase() === targetEmail,
          )
        : MOCK_ACCOUNTS.find(
              (acc) =>
                  acc.account_status === 'approved' &&
                  EMPLOYEE_ROLES.includes(acc.role),
          );

    if (!matched || !EMPLOYEE_ROLES.includes(matched.role)) {
        return {
            ok: false,
            message:
                'Login Google hanya diperuntukkan bagi karyawan/pegawai (Mentor, Pembimbing, atau Admin).',
        };
    }

    if (matched.account_status !== 'approved') {
        return {
            ok: false,
            message: 'Akun karyawan Anda belum aktif atau sedang ditangguhkan.',
        };
    }

    const { password: _, ...safeUser } = matched;
    saveSessionUser(safeUser);

    return {
        ok: true,
        user: safeUser,
    };
}

const NAMA_BULAN_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];
const NAMA_HARI_ID = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
];

export interface WibTimeInfo {
    year: number;
    monthIndex: number;
    date: number;
    dayIndex: number;
    hour: number;
    minute: number;
    second: number;
    sapaan: 'Selamat Pagi' | 'Selamat Siang' | 'Selamat Sore' | 'Selamat Malam';
    tanggalHariIni: string;
    jamMenitWib: string;
    jamLengkapWib: string;
}

export function getWibTimeInfo(sourceDate: Date = new Date()): WibTimeInfo {
    const wibMs = sourceDate.getTime() + 7 * 60 * 60 * 1000;
    const wib = new Date(wibMs);

    const year = wib.getUTCFullYear();
    const monthIndex = wib.getUTCMonth();
    const date = wib.getUTCDate();
    const dayIndex = wib.getUTCDay();
    const hour = wib.getUTCHours();
    const minute = wib.getUTCMinutes();
    const second = wib.getUTCSeconds();

    const sapaan: WibTimeInfo['sapaan'] =
        hour >= 4 && hour < 11
            ? 'Selamat Pagi'
            : hour >= 11 && hour < 15
              ? 'Selamat Siang'
              : hour >= 15 && hour < 18
                ? 'Selamat Sore'
                : 'Selamat Malam';

    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    const ss = String(second).padStart(2, '0');

    return {
        year,
        monthIndex,
        date,
        dayIndex,
        hour,
        minute,
        second,
        sapaan,
        tanggalHariIni: `${NAMA_HARI_ID[dayIndex]}, ${date} ${NAMA_BULAN_ID[monthIndex]} ${year}`,
        jamMenitWib: `${hh}:${mm} WIB`,
        jamLengkapWib: `${hh}:${mm}:${ss} WIB`,
    };
}
