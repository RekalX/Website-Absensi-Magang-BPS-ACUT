import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AccAbsenWorkspace from '@/components/acc-absen-workspace';
import KelolaMagangWorkspace, {
    loadSavedArsipSurat,
    loadSavedPesertaMagang,
} from '@/components/kelola-magang-workspace';
import MasterPartnerWorkspace from '@/components/master-partner-workspace';
import NavIcon, {
    type NavIconName,
    SidebarEdgeToggle,
} from '@/components/nav-icon';
import {
    countPendingApprovals,
    loadAttendanceRecords,
    loadLeaveRecords,
    subscribeAttendanceSync,
} from '@/lib/attendance';
import {
    clearSessionUser,
    getSavedSessionUser,
    getWibTimeInfo,
    MOCK_ACCOUNTS,
    saveSessionUser,
} from '@/lib/auth';
import type { User } from '@/types/auth';

type AdminMenuKey =
    | 'admin-dashboard'
    | 'acc-absen'
    | 'master-partner'
    | 'surat-masuk'
    | 'surat-keluar'
    | 'peserta-magang';

const ADMIN_MENU_LABELS: Record<AdminMenuKey, string> = {
    'admin-dashboard': 'Dashboard',
    'acc-absen': 'ACC Absen User',
    'master-partner': 'Master Partner',
    'surat-masuk': 'Surat Permohonan (Surat Masuk)',
    'surat-keluar': 'Surat Balasan (Surat Keluar)',
    'peserta-magang': 'Peserta Magang',
};

const TOP_ADMIN_ITEMS: {
    key: AdminMenuKey;
    label: string;
    icon: NavIconName;
}[] = [
    { key: 'admin-dashboard', label: 'Dashboard', icon: 'dashboard' },
    { key: 'acc-absen', label: 'ACC Absen', icon: 'acc-absen' },
    { key: 'master-partner', label: 'Master Partner', icon: 'master-partner' },
];

const KELOLA_MAGANG_ITEMS: {
    key: AdminMenuKey;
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

export interface DashboardAdminProps {
    onSwitchRole?: (role: 'superadmin' | 'admin') => void;
}

export default function DashboardAdmin({
    onSwitchRole,
}: DashboardAdminProps = {}) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [adminMenu, setAdminMenu] = useState<AdminMenuKey>('admin-dashboard');
    const [kelolaMagangOpen, setKelolaMagangOpen] = useState(true);
    const [user] = useState<User | null>(() => getSavedSessionUser());
    const [currentTime, setCurrentTime] = useState(() => new Date());
    const [pendingCounts, setPendingCounts] = useState(() =>
        countPendingApprovals(loadAttendanceRecords(), loadLeaveRecords()),
    );

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        return subscribeAttendanceSync(() => {
            setPendingCounts(
                countPendingApprovals(
                    loadAttendanceRecords(),
                    loadLeaveRecords(),
                ),
            );
        });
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
        adminMenu === 'surat-masuk' ||
        adminMenu === 'surat-keluar' ||
        adminMenu === 'peserta-magang';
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

    const handleSwitchToSuperadmin = () => {
        const preset = MOCK_ACCOUNTS.find((acc) => acc.role === 'superadmin');
        if (preset) {
            const { password: _, ...superUser } = preset;
            saveSessionUser(superUser);
        }
        if (onSwitchRole) {
            onSwitchRole('superadmin');
        } else {
            router.visit('/dashboard');
        }
    };

    return (
        <div className="app-shell" data-collapsed={sidebarCollapsed}>
            <Head title="Dashboard Admin: SIMAGANG BPS Kabupaten Aceh Utara" />

            {mobileOpen && (
                <div
                    className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            <aside
                aria-label="Navigasi Admin"
                data-expanded={isSidebarExpanded}
                data-mobile-open={mobileOpen}
                className={`app-sidebar fixed inset-y-0 left-0 z-40 flex h-screen shrink-0 flex-col justify-between lg:sticky lg:top-0 lg:translate-x-0 ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div>
                    <div className="sidebar-brand-header flex items-center justify-between gap-2.5 border-b border-[var(--color-rule)] p-3.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--color-rule)] bg-[var(--color-accent-soft)]">
                                <img
                                    src="/logo_bps.png"
                                    alt="Logo BPS"
                                    width={20}
                                    height={20}
                                    className="h-5 w-5 object-contain"
                                />
                            </div>
                            <div className="sidebar-brand-copy min-w-0">
                                <div className="truncate text-sm font-bold text-[var(--color-ink)]">
                                    SIMAGANG
                                </div>
                                <div className="truncate text-xs text-[var(--color-muted)]">
                                    BPS Aceh Utara
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            className="p-1 text-xs text-[var(--color-muted)] underline lg:hidden"
                        >
                            Tutup
                        </button>
                    </div>

                    <nav
                        className="sidebar-nav-track overflow-y-auto p-3"
                        aria-label="Menu Admin"
                    >
                        {TOP_ADMIN_ITEMS.map((item) => {
                            const isActive = adminMenu === item.key;
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    data-tooltip={item.label}
                                    data-active={isActive}
                                    aria-current={isActive ? 'page' : undefined}
                                    onClick={() => {
                                        setAdminMenu(item.key);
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
                                    <span className="nav-item-label flex flex-1 items-center justify-between gap-2">
                                        <span className="truncate">
                                            {item.label}
                                        </span>
                                        {item.key === 'acc-absen' &&
                                            pendingCounts.totalPending > 0 && (
                                                <span className="measured shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                                    {pendingCounts.totalPending}
                                                </span>
                                            )}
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
                                <span className="nav-item-group-trigger flex min-w-0 flex-1 items-center gap-3">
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
                                    className={`nav-chevron-anim h-3.5 w-3.5 shrink-0 text-[var(--color-muted)] ${kelolaMagangOpen ? 'rotate-180' : ''}`}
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
                                                adminMenu === sub.key;
                                            return (
                                                <button
                                                    key={sub.key}
                                                    type="button"
                                                    data-tooltip={
                                                        sub.shortLabel
                                                    }
                                                    data-active={isSubActive}
                                                    aria-current={
                                                        isSubActive
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    onClick={() => {
                                                        setAdminMenu(sub.key);
                                                        setMobileOpen(false);
                                                    }}
                                                    className="nav-item-animated !min-h-[38px] !px-2 !py-1.5 !text-xs"
                                                >
                                                    <span className="nav-item-icon-slot nav-item-icon-slot--sub">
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
                    </nav>
                </div>

                <div className="space-y-3 border-t border-[var(--color-rule)] p-3.5">
                    <div className="sidebar-footer-details space-y-1">
                        <span className="inline-block rounded-md bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                            Admin
                        </span>
                        <div className="truncate pt-0.5 text-xs font-semibold text-[var(--color-ink)]">
                            {user?.name ?? 'Gestyan Ramadhan, S.Tr.Stat.'}
                        </div>
                        <div className="truncate text-xs text-[var(--color-muted)]">
                            {user?.email ?? 'gestyan.ipds111@gmail.com'}
                        </div>
                    </div>
                    <button
                        type="button"
                        title="Keluar Sesi"
                        aria-label="Keluar Sesi"
                        onClick={handleLogout}
                        className="console-btn console-btn--sm w-full !px-2"
                    >
                        <NavIcon
                            name="logout"
                            className="h-3.5 w-3.5 shrink-0"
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

            <div className="app-canvas">
                <header className="flex h-14 items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-white px-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <h1 className="truncate text-base font-bold text-[var(--color-ink)]">
                            {ADMIN_MENU_LABELS[adminMenu]}
                        </h1>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                        <div className="inline-flex items-center rounded-lg border border-[var(--color-rule)] bg-slate-100 p-0.5 text-xs">
                            <button
                                type="button"
                                onClick={handleSwitchToSuperadmin}
                                className="rounded-md px-2.5 py-1 font-medium text-[var(--color-muted)] transition-colors hover:text-[var(--color-ink)]"
                            >
                                Superadmin
                            </button>
                            <span className="rounded-md bg-white px-2.5 py-1 font-semibold text-[var(--color-accent)]">
                                Admin
                            </span>
                        </div>
                        <span className="hidden text-xs font-medium text-[var(--color-muted)] sm:inline">
                            {user?.username ?? 'admin.bps'}
                        </span>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6">
                    <div key={adminMenu} className="tab-enter space-y-5">
                        {adminMenu === 'admin-dashboard' && (
                            <div className="space-y-5">
                                <section className="card-interactive flex flex-col justify-between gap-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 sm:flex-row sm:items-center">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-block rounded-md bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                                                Panel Admin: Dashboard
                                            </span>
                                            <span className="text-xs font-medium text-[var(--color-muted)]">
                                                {tanggalHariIni}, {jamMenitWib}
                                            </span>
                                        </div>
                                        <h2 className="!max-w-none text-xl font-bold text-[var(--color-ink)] sm:text-2xl sm:whitespace-nowrap">
                                            {sapaan},{' '}
                                            {user?.name ??
                                                'Gestyan Ramadhan, S.Tr.Stat.'}
                                        </h2>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            Selamat datang di halaman Admin.
                                            Akses verifikasi ACC absensi user,
                                            mitra kampus, surat permohonan
                                            masuk, surat balasan keluar, dan
                                            peserta magang.
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAdminMenu('acc-absen')
                                            }
                                            className="console-btn console-btn--primary console-btn--sm"
                                        >
                                            <NavIcon
                                                name="acc-absen"
                                                className="h-3.5 w-3.5"
                                            />
                                            <span>
                                                ACC Absen User
                                                {pendingCounts.totalPending > 0
                                                    ? ` (${pendingCounts.totalPending})`
                                                    : ''}
                                            </span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAdminMenu('surat-masuk')
                                            }
                                            className="console-btn console-btn--sm"
                                        >
                                            <NavIcon
                                                name="surat-masuk"
                                                className="h-3.5 w-3.5"
                                            />
                                            <span>Arsip Surat Masuk</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setAdminMenu('peserta-magang')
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
                                    aria-label="Pintasan Modul Kelola Magang Admin"
                                    className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"
                                >
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAdminMenu('acc-absen')
                                        }
                                        className="card-interactive space-y-2 rounded-xl border border-[var(--color-rule)] bg-white p-4 text-left"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-[var(--color-muted)]">
                                                ACC Absen User
                                            </span>
                                            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                                {pendingCounts.totalPending > 0
                                                    ? 'Menunggu ACC'
                                                    : 'Terkini'}
                                            </span>
                                        </div>
                                        <div className="measured text-2xl font-bold text-[var(--color-ink)]">
                                            {pendingCounts.totalPending}
                                        </div>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            {pendingCounts.attendancePending}{' '}
                                            absen harian dan{' '}
                                            {pendingCounts.leavePending}{' '}
                                            pengajuan izin menunggu persetujuan
                                            Admin.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAdminMenu('surat-masuk')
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
                                            Input nomor surat permohonan masuk
                                            agar langsung muncul di pilihan
                                            Peserta Magang.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAdminMenu('surat-keluar')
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
                                            Monitoring arsip surat balasan
                                            keluar beserta pengingat tautan soft
                                            copy dokumen.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setAdminMenu('peserta-magang')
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
                                            Form peserta magang terhubung nomor
                                            surat dengan dropdown bertingkat
                                            Kampus Aceh dan SMK Aceh Utara.
                                        </p>
                                    </button>
                                </section>
                            </div>
                        )}

                        {adminMenu === 'master-partner' && (
                            <MasterPartnerWorkspace
                                onNavigateMenu={(target) =>
                                    setAdminMenu(target)
                                }
                            />
                        )}

                        {adminMenu === 'acc-absen' && (
                            <AccAbsenWorkspace
                                reviewerName={
                                    user?.name ?? 'Gestyan Ramadhan, S.Tr.Stat.'
                                }
                            />
                        )}

                        {(adminMenu === 'surat-masuk' ||
                            adminMenu === 'surat-keluar' ||
                            adminMenu === 'peserta-magang') && (
                            <KelolaMagangWorkspace
                                activeMenu={adminMenu}
                                onNavigateMenu={(target) =>
                                    setAdminMenu(target)
                                }
                                roleLabel="Admin"
                            />
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
