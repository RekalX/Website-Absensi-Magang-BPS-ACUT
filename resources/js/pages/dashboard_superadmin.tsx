import { Head, router } from '@inertiajs/react';
import { type FormEvent, useEffect, useState } from 'react';
import KelolaMagangWorkspace, {
    loadSavedArsipSurat,
    loadSavedPesertaMagang,
} from '@/components/kelola-magang-workspace';
import MasterPartnerWorkspace from '@/components/master-partner-workspace';
import NavIcon, {
    type NavIconName,
    SidebarEdgeToggle,
    SidebarNavTrack,
} from '@/components/nav-icon';
import {
    clearSessionUser,
    getSavedSessionUser,
    getWibTimeInfo,
    MOCK_ACCOUNTS,
    saveSessionUser,
} from '@/lib/auth';
import type { User } from '@/types/auth';

interface StaffAccountItem {
    id: string;
    name: string;
    email: string;
    role: 'superadmin' | 'admin';
}

const STAFF_ACCOUNTS_STORAGE_KEY = 'simagang_bps_acut_staff_accounts_v1';

function loadSavedStaffAccounts(): StaffAccountItem[] {
    const defaultAccounts: StaffAccountItem[] = MOCK_ACCOUNTS.filter(
        (acc) => acc.role === 'superadmin' || acc.role === 'admin',
    ).map((acc) => ({
        id: acc.username,
        name: acc.name,
        email: acc.email,
        role: acc.role === 'superadmin' ? 'superadmin' : 'admin',
    }));

    if (typeof window === 'undefined') {
        return defaultAccounts;
    }

    try {
        const raw = window.localStorage.getItem(STAFF_ACCOUNTS_STORAGE_KEY);
        if (!raw) {
            return defaultAccounts;
        }
        const parsed = JSON.parse(raw) as StaffAccountItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
        }
    } catch {
        return defaultAccounts;
    }

    return defaultAccounts;
}

type SuperadminMenuKey =
    | 'superadmin-dashboard'
    | 'master-partner'
    | 'kelola-user'
    | 'surat-masuk'
    | 'surat-keluar'
    | 'peserta-magang';

const SUPERADMIN_MENU_LABELS: Record<SuperadminMenuKey, string> = {
    'superadmin-dashboard': 'Dashboard',
    'master-partner': 'Master Partner',
    'kelola-user': 'Kelola User (Pegawai)',
    'surat-masuk': 'Surat Permohonan (Surat Masuk)',
    'surat-keluar': 'Surat Balasan (Surat Keluar)',
    'peserta-magang': 'Peserta Magang',
};

const TOP_MENU_ITEMS: {
    key: SuperadminMenuKey;
    label: string;
    icon: NavIconName;
}[] = [
    { key: 'superadmin-dashboard', label: 'Dashboard', icon: 'dashboard' },
    { key: 'master-partner', label: 'Master Partner', icon: 'master-partner' },
    { key: 'kelola-user', label: 'Kelola User', icon: 'kelola-user' },
];

const KELOLA_MAGANG_ITEMS: {
    key: SuperadminMenuKey;
    label: string;
    shortLabel: string;
    icon: NavIconName;
}[] = [
    {
        key: 'surat-masuk',
        label: 'Surat Permohonan (Surat Masuk)',
        shortLabel: 'Surat Permohonan',
        icon: 'surat-masuk',
    },
    {
        key: 'surat-keluar',
        label: 'Surat Balasan (Surat Keluar)',
        shortLabel: 'Surat Balasan',
        icon: 'surat-keluar',
    },
    {
        key: 'peserta-magang',
        label: 'Peserta Magang',
        shortLabel: 'Peserta Magang',
        icon: 'peserta-magang',
    },
];

export interface DashboardSuperadminProps {
    onSwitchRole?: (role: 'superadmin' | 'admin') => void;
}

export default function DashboardSuperadmin({
    onSwitchRole,
}: DashboardSuperadminProps = {}) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [superMenu, setSuperMenu] = useState<SuperadminMenuKey>(
        'superadmin-dashboard',
    );
    const [kelolaMagangOpen, setKelolaMagangOpen] = useState(true);
    const [user] = useState<User | null>(() => getSavedSessionUser());
    const [currentTime, setCurrentTime] = useState(() => new Date());
    const [staffAccounts, setStaffAccounts] = useState<StaffAccountItem[]>(() =>
        loadSavedStaffAccounts(),
    );
    const [newUserName, setNewUserName] = useState('');
    const [newUserEmail, setNewUserEmail] = useState('');
    const [newUserRole, setNewUserRole] =
        useState<StaffAccountItem['role']>('admin');
    const [userFormError, setUserFormError] = useState('');

    const handleAddStaffAccount = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmedName = newUserName.trim();
        const trimmedEmail = newUserEmail.trim().toLowerCase();

        if (!trimmedName || !trimmedEmail) {
            setUserFormError('Nama dan Email wajib diisi.');
            return;
        }

        const isDuplicate = staffAccounts.some(
            (acc) => acc.email.toLowerCase() === trimmedEmail,
        );
        if (isDuplicate) {
            setUserFormError('Email sudah terdaftar pada daftar akun.');
            return;
        }

        const nextAccounts: StaffAccountItem[] = [
            ...staffAccounts,
            {
                id: `user-${Date.now()}`,
                name: trimmedName,
                email: trimmedEmail,
                role: newUserRole,
            },
        ];

        setStaffAccounts(nextAccounts);
        try {
            window.localStorage.setItem(
                STAFF_ACCOUNTS_STORAGE_KEY,
                JSON.stringify(nextAccounts),
            );
        } catch {
            setUserFormError('');
        }

        setNewUserName('');
        setNewUserEmail('');
        setUserFormError('');
    };

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!mobileOpen) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMobileOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [mobileOpen]);

    const { sapaan, tanggalHariIni, jamMenitWib } = getWibTimeInfo(currentTime);
    const isKelolaMagangActive =
        superMenu === 'surat-masuk' ||
        superMenu === 'surat-keluar' ||
        superMenu === 'peserta-magang';
    const isSidebarExpanded = !sidebarCollapsed;

    const handleToggleSidebar = () => {
        if (window.matchMedia('(min-width: 1024px)').matches) {
            setSidebarCollapsed((prev) => !prev);
        } else {
            setMobileOpen((prev) => !prev);
        }
    };

    const handleLogout = () => {
        clearSessionUser();
        router.visit('/login');
    };

    const handleSwitchToAdmin = () => {
        const preset = MOCK_ACCOUNTS.find((acc) => acc.role === 'admin');
        if (preset) {
            const { password: _, ...adminUser } = preset;
            saveSessionUser(adminUser);
        }
        if (onSwitchRole) {
            onSwitchRole('admin');
        } else {
            router.visit('/dashboard');
        }
    };

    return (
        <div className="app-shell" data-collapsed={sidebarCollapsed}>
            <Head title="Dashboard Superadmin: SIMAGANG BPS Kabupaten Aceh Utara" />

            {mobileOpen && (
                <div
                    className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            <div className="app-sidebar-rail">
                <aside
                    aria-label="Navigasi Superadmin"
                    data-expanded={isSidebarExpanded}
                    data-mobile-open={mobileOpen}
                    className={`app-sidebar fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col justify-between lg:relative lg:inset-auto lg:translate-x-0 ${
                        mobileOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                >
                <div className="sidebar-top-group">
                    <div className="sidebar-brand-header">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div className="sidebar-brand-emblem">
                                <img
                                    src="/logo_bps.png"
                                    alt="Logo BPS"
                                    width={20}
                                    height={20}
                                    className="h-5 w-5 object-contain"
                                />
                            </div>
                            <div className="sidebar-brand-copy min-w-0">
                                <div className="sidebar-brand-title truncate text-sm font-bold">
                                    SIMAGANG
                                </div>
                                <div className="sidebar-brand-subtitle truncate text-xs">
                                    BPS Aceh Utara
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            className="min-h-[44px] px-2.5 text-xs font-medium text-[var(--color-muted)] underline hover:text-[var(--color-ink)] lg:hidden"
                        >
                            Tutup
                        </button>
                    </div>

                    <SidebarNavTrack
                        ariaLabel="Menu Superadmin"
                        activeKey={superMenu}
                        isExpanded={isSidebarExpanded}
                        submenuOpen={kelolaMagangOpen}
                    >
                        {TOP_MENU_ITEMS.map((item) => {
                            const isActive = superMenu === item.key;
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    data-tooltip={item.label}
                                    data-active={isActive}
                                    aria-current={isActive ? 'page' : undefined}
                                    onClick={() => {
                                        setSuperMenu(item.key);
                                        setMobileOpen(false);
                                    }}
                                    className="nav-item-animated"
                                >
                                    <span className="nav-item-icon-slot">
                                        <NavIcon
                                            name={item.icon}
                                            className="nav-item-icon h-4 w-4"
                                        />
                                    </span>
                                    <span className="nav-item-label">
                                        {item.label}
                                    </span>
                                </button>
                            );
                        })}

                        <div className="pt-0.5">
                            <button
                                type="button"
                                data-tooltip="Kelola Magang"
                                data-active={
                                    !kelolaMagangOpen && isKelolaMagangActive
                                }
                                data-group-active={
                                    kelolaMagangOpen && isKelolaMagangActive
                                }
                                aria-expanded={kelolaMagangOpen}
                                onClick={() =>
                                    setKelolaMagangOpen((prev) => !prev)
                                }
                                className="nav-item-animated justify-between"
                            >
                                <span className="nav-item-group-trigger flex min-w-0 flex-1 items-center gap-2.5">
                                    <span className="nav-item-icon-slot">
                                        <NavIcon
                                            name="kelola-magang"
                                            className="nav-item-icon h-4 w-4"
                                        />
                                    </span>
                                    <span className="nav-item-label">
                                        Kelola Magang
                                    </span>
                                </span>
                                <NavIcon
                                    name="chevron-down"
                                    className={`nav-chevron-anim h-3.5 w-3.5 shrink-0 ${kelolaMagangOpen ? 'rotate-180' : ''}`}
                                />
                            </button>

                            <div
                                className="nav-submenu-collapse"
                                data-open={kelolaMagangOpen}
                            >
                                <div className="nav-submenu-inner">
                                    <div className="nav-submenu-tree">
                                        {KELOLA_MAGANG_ITEMS.map((sub) => {
                                            const isSubActive =
                                                superMenu === sub.key;
                                            return (
                                                <button
                                                    key={sub.key}
                                                    type="button"
                                                    data-tooltip={
                                                        sub.shortLabel
                                                    }
                                                    data-active={
                                                        kelolaMagangOpen &&
                                                        isSubActive
                                                    }
                                                    aria-current={
                                                        isSubActive
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    onClick={() => {
                                                        setSuperMenu(sub.key);
                                                        setMobileOpen(false);
                                                    }}
                                                    className="nav-item-animated nav-item-animated--sub"
                                                >
                                                    <span className="nav-item-icon-slot">
                                                        <NavIcon
                                                            name={sub.icon}
                                                            className="nav-item-icon h-3.5 w-3.5"
                                                        />
                                                    </span>
                                                    <span className="nav-item-label">
                                                        {sub.shortLabel}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </SidebarNavTrack>
                </div>

                <div className="sidebar-footer">
                    <div className="sidebar-footer-details space-y-1">
                        <span className="sidebar-role-badge">Superadmin</span>
                        <div className="sidebar-user-name truncate pt-0.5 text-xs font-semibold">
                            {user?.name ??
                                'Iqbal Firdaus, SST, M.App.Ec, M.Si.'}
                        </div>
                        <div className="sidebar-user-email truncate text-xs">
                            {user?.email ?? 'iqbal.ipds1111@gmail.com'}
                        </div>
                    </div>
                    <button
                        type="button"
                        data-tooltip="Keluar Sesi"
                        aria-label="Keluar Sesi"
                        onClick={handleLogout}
                        className="sidebar-logout-btn"
                    >
                        <NavIcon
                            name="logout"
                            className="h-4 w-4 shrink-0"
                        />
                        <span className="sidebar-logout-label">
                            Keluar Sesi
                        </span>
                    </button>
                </div>
                <SidebarEdgeToggle
                    isExpanded={isSidebarExpanded}
                    onClick={handleToggleSidebar}
                />
                </aside>
            </div>

            <div className="app-canvas">
                <header className="flex h-14 items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-white px-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <h1 className="truncate text-base font-bold text-[var(--color-ink)]">
                            {SUPERADMIN_MENU_LABELS[superMenu]}
                        </h1>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                        <div className="inline-flex items-center rounded-lg border border-[var(--color-rule)] bg-slate-100 p-0.5 text-xs">
                            <span className="rounded-md bg-white px-2.5 py-1 font-semibold text-[var(--color-accent)]">
                                Superadmin
                            </span>
                            <button
                                type="button"
                                onClick={handleSwitchToAdmin}
                                className="rounded-md px-2.5 py-1 font-medium text-[var(--color-muted)] transition-colors hover:text-[var(--color-ink)]"
                            >
                                Admin
                            </button>
                        </div>
                        <span className="hidden text-xs font-medium text-[var(--color-muted)] sm:inline">
                            {user?.username ?? 'superadmin.bps'}
                        </span>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6">
                    <div key={superMenu} className="tab-enter space-y-5">
                        {superMenu === 'superadmin-dashboard' && (
                            <div className="space-y-5">
                                <section className="card-interactive flex flex-col justify-between gap-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 sm:flex-row sm:items-center">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-block rounded-md bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                                                Panel Superadmin: Dashboard
                                            </span>
                                            <span className="text-xs font-medium text-[var(--color-muted)]">
                                                {tanggalHariIni}, {jamMenitWib}
                                            </span>
                                        </div>
                                        <h2 className="!max-w-none text-xl font-bold text-[var(--color-ink)] sm:text-2xl sm:whitespace-nowrap">
                                            {sapaan},{' '}
                                            {user?.name ??
                                                'Iqbal Firdaus, SST, M.App.Ec, M.Si.'}
                                        </h2>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            Selamat datang di halaman
                                            Superadmin. Akses penuh pengelolaan
                                            mitra kampus, akun pegawai, surat
                                            permohonan, surat balasan, dan
                                            peserta magang.
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSuperMenu('surat-masuk')
                                            }
                                            className="console-btn console-btn--primary console-btn--sm"
                                        >
                                            <NavIcon
                                                name="surat-masuk"
                                                className="h-3.5 w-3.5"
                                            />
                                            <span>Buka Arsip Surat Masuk</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSuperMenu('peserta-magang')
                                            }
                                            className="console-btn console-btn--sm"
                                        >
                                            <NavIcon
                                                name="peserta-magang"
                                                className="h-3.5 w-3.5"
                                            />
                                            <span>Peserta Magang</span>
                                        </button>
                                    </div>
                                </section>

                                <section
                                    aria-label="Pintasan Modul Kelola Magang"
                                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSuperMenu('surat-masuk')
                                        }
                                        className="card-interactive space-y-2 rounded-xl border border-[var(--color-rule)] bg-white p-4 text-left"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[var(--color-muted)]">
                                                Surat Permohonan (Masuk)
                                            </span>
                                            <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                                                Masuk
                                            </span>
                                        </div>
                                        <div className="measured text-2xl font-bold text-[var(--color-ink)]">
                                            {
                                                loadSavedArsipSurat().filter(
                                                    (s) => s.jenis === 'masuk',
                                                ).length
                                            }
                                        </div>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            Kelola nomor surat permohonan masuk
                                            yang otomatis terhubung ke
                                            pendaftaran peserta magang.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSuperMenu('surat-keluar')
                                        }
                                        className="card-interactive space-y-2 rounded-xl border border-[var(--color-rule)] bg-white p-4 text-left"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[var(--color-muted)]">
                                                Surat Balasan (Keluar)
                                            </span>
                                            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                                Keluar
                                            </span>
                                        </div>
                                        <div className="measured text-2xl font-bold text-[var(--color-ink)]">
                                            {
                                                loadSavedArsipSurat().filter(
                                                    (s) => s.jenis === 'keluar',
                                                ).length
                                            }
                                        </div>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            Pantau arsip surat balasan
                                            penerimaan magang BPS Kabupaten Aceh
                                            Utara beserta soft copy.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSuperMenu('peserta-magang')
                                        }
                                        className="card-interactive space-y-2 rounded-xl border border-[var(--color-rule)] bg-white p-4 text-left"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[var(--color-muted)]">
                                                Peserta Magang Terdaftar
                                            </span>
                                            <span className="rounded bg-[var(--color-accent-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--color-accent)]">
                                                Terhubung Surat
                                            </span>
                                        </div>
                                        <div className="measured text-2xl font-bold text-[var(--color-ink)]">
                                            {loadSavedPesertaMagang().length}
                                        </div>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            Verifikasi nomor surat masuk dengan
                                            deteksi otomatis Perguruan Tinggi
                                            Aceh dan SMK Aceh Utara.
                                        </p>
                                    </button>
                                </section>
                            </div>
                        )}

                        {superMenu === 'master-partner' && (
                            <MasterPartnerWorkspace
                                onNavigateMenu={(target) =>
                                    setSuperMenu(target)
                                }
                            />
                        )}

                        {(superMenu === 'surat-masuk' ||
                            superMenu === 'surat-keluar' ||
                            superMenu === 'peserta-magang') && (
                            <KelolaMagangWorkspace
                                activeMenu={superMenu}
                                onNavigateMenu={(target) =>
                                    setSuperMenu(target)
                                }
                                roleLabel="Superadmin"
                            />
                        )}

                        {superMenu === 'kelola-user' && (
                            <div className="space-y-4">
                                <section className="space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5">
                                    <div>
                                        <h2 className="text-sm font-bold text-[var(--color-ink)]">
                                            Tambah Akun Pegawai
                                        </h2>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            Tambahkan akun pengelola baru dengan
                                            mengisi nama lengkap dan alamat
                                            email aktif.
                                        </p>
                                    </div>

                                    <form
                                        onSubmit={handleAddStaffAccount}
                                        className="grid grid-cols-1 items-end gap-3 sm:grid-cols-12"
                                    >
                                        <div className="space-y-1 sm:col-span-4">
                                            <label
                                                htmlFor="kelola-user-nama"
                                                className="block text-xs font-semibold text-[var(--color-ink)]"
                                            >
                                                Nama
                                            </label>
                                            <input
                                                id="kelola-user-nama"
                                                type="text"
                                                required
                                                value={newUserName}
                                                onChange={(e) => {
                                                    setNewUserName(
                                                        e.target.value,
                                                    );
                                                    if (userFormError)
                                                        setUserFormError('');
                                                }}
                                                placeholder="Contoh: Gestyan Ramadhan, S.Tr.Stat."
                                                className="console-input w-full text-xs"
                                            />
                                        </div>

                                        <div className="space-y-1 sm:col-span-4">
                                            <label
                                                htmlFor="kelola-user-email"
                                                className="block text-xs font-semibold text-[var(--color-ink)]"
                                            >
                                                Email
                                            </label>
                                            <input
                                                id="kelola-user-email"
                                                type="email"
                                                required
                                                value={newUserEmail}
                                                onChange={(e) => {
                                                    setNewUserEmail(
                                                        e.target.value,
                                                    );
                                                    if (userFormError)
                                                        setUserFormError('');
                                                }}
                                                placeholder="Contoh: Gestyan Ramadhan, S.Tr.Stat."
                                                className="console-input w-full text-xs"
                                            />
                                        </div>

                                        <div className="space-y-1 sm:col-span-2">
                                            <label
                                                htmlFor="kelola-user-role"
                                                className="block text-xs font-semibold text-[var(--color-ink)]"
                                            >
                                                Role
                                            </label>
                                            <select
                                                id="kelola-user-role"
                                                value={newUserRole}
                                                onChange={(e) =>
                                                    setNewUserRole(
                                                        e.target
                                                            .value as StaffAccountItem['role'],
                                                    )
                                                }
                                                className="console-input w-full text-xs"
                                            >
                                                <option value="admin">
                                                    Admin
                                                </option>
                                                <option value="superadmin">
                                                    Superadmin
                                                </option>
                                            </select>
                                        </div>

                                        <div className="sm:col-span-2">
                                            <button
                                                type="submit"
                                                className="console-btn console-btn--primary w-full"
                                            >
                                                <span>+ Tambah Akun</span>
                                            </button>
                                        </div>
                                    </form>

                                    {userFormError && (
                                        <p
                                            role="alert"
                                            className="text-xs font-medium text-[var(--color-bad)]"
                                        >
                                            {userFormError}
                                        </p>
                                    )}
                                </section>

                                <section className="space-y-3 rounded-xl border border-[var(--color-rule)] bg-white p-5">
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="text-sm font-bold text-[var(--color-ink)]">
                                            Daftar Akun Pegawai Pengelola
                                            SIMAGANG BPS Kabupaten Aceh Utara
                                        </h2>
                                        <span className="measured text-xs font-semibold text-[var(--color-muted)]">
                                            {staffAccounts.length} Akun
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                                        {staffAccounts.map((acc) => (
                                            <div
                                                key={acc.id}
                                                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-rule)] p-3.5"
                                            >
                                                <div className="min-w-0">
                                                    <div className="truncate font-bold text-[var(--color-ink)]">
                                                        {acc.name}
                                                    </div>
                                                    <div className="truncate text-[var(--color-muted)]">
                                                        {acc.email}
                                                    </div>
                                                </div>
                                                <span className="shrink-0 rounded bg-[var(--color-accent-soft)] px-2 py-0.5 font-semibold text-[var(--color-accent)]">
                                                    {acc.role === 'superadmin'
                                                        ? 'Superadmin'
                                                        : 'Admin'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
