import { Head, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import NavIcon, {
    type NavIconName,
    SidebarEdgeToggle,
    SidebarNavTrack,
} from '@/components/nav-icon';
import {
    type ApprovalStatus,
    type AttendanceRecord,
    getApprovalLabel,
    getWibDateIso,
    isDateInLeaveRange,
    type LeaveRecord,
    loadAttendanceRecords,
    loadLeaveRecords,
    normalizeUserKey,
    recordUserCheckIn,
    recordUserLogbookAndCheckOut,
    resolveUserInstansi,
    submitUserLeave,
    subscribeAttendanceSync,
} from '@/lib/attendance';
import {
    clearSessionUser,
    getSavedSessionUser,
    getWibTimeInfo,
} from '@/lib/auth';
import type { User } from '@/types/auth';
import DashboardAdmin from './dashboard_admin';
import DashboardSuperadmin from './dashboard_superadmin';

type MenuKey = 'beranda' | 'absen-harian' | 'izin' | 'profil';
type DayStatus = 'Hadir' | 'Terlambat' | 'Izin' | 'Libur' | null;

const MENU_ITEMS: { key: MenuKey; label: string; icon: NavIconName }[] = [
    { key: 'beranda', label: 'Beranda', icon: 'beranda' },
    {
        key: 'absen-harian',
        label: 'Absen Harian & Logbook',
        icon: 'absen-harian',
    },
    { key: 'izin', label: 'Pengajuan Izin & Sakit', icon: 'izin' },
    { key: 'profil', label: 'Profil & Kartu ID', icon: 'profil' },
];

const NAMA_BULAN = [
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
const HARI_KALENDER = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const ROLE_LABELS: Record<string, string> = {
    superadmin: 'Superadmin',
    admin: 'Admin',
    mentor: 'Mentor Magang (Level 3)',
    pembimbing: 'Pembimbing Magang (Level 2)',
    peserta: 'Peserta Magang (Level 1)',
};

// SKB 3 Menteri 2026
const LIBUR_NASIONAL_2026: Record<string, string> = {
    '2026-01-01': 'Tahun Baru 2026 Masehi',
    '2026-01-16': 'Isra Mikraj Nabi Muhammad SAW',
    '2026-02-17': 'Tahun Baru Imlek 2577 Kongzili',
    '2026-02-18': 'Cuti Bersama Imlek 2577 Kongzili',
    '2026-03-19': 'Hari Suci Nyepi Tahun Baru Saka 1948',
    '2026-03-20': 'Cuti Bersama Nyepi 1948',
    '2026-03-21': 'Hari Raya Idulfitri 1447 H',
    '2026-03-22': 'Hari Raya Idulfitri 1447 H',
    '2026-03-23': 'Cuti Bersama Idulfitri 1447 H',
    '2026-03-24': 'Cuti Bersama Idulfitri 1447 H',
    '2026-03-26': 'Cuti Bersama Idulfitri 1447 H',
    '2026-04-03': 'Wafat Yesus Kristus',
    '2026-04-05': 'Kebangkitan Yesus Kristus (Paskah)',
    '2026-05-01': 'Hari Buruh Internasional',
    '2026-05-14': 'Kenaikan Yesus Kristus',
    '2026-05-15': 'Cuti Bersama Kenaikan Yesus Kristus',
    '2026-05-27': 'Hari Raya Iduladha 1447 H',
    '2026-05-28': 'Cuti Bersama Iduladha 1447 H',
    '2026-05-31': 'Hari Raya Waisak 2570 BE',
    '2026-06-01': 'Hari Lahir Pancasila',
    '2026-06-16': '1 Muharam Tahun Baru Islam 1448 H',
    '2026-08-17': 'Hari Kemerdekaan RI',
    '2026-08-25': 'Maulid Nabi Muhammad SAW',
    '2026-12-24': 'Cuti Bersama Natal',
    '2026-12-25': 'Hari Raya Natal',
};

const LIBUR_TETAP_TAHUNAN: Record<string, string> = {
    '01-01': 'Tahun Baru Masehi',
    '05-01': 'Hari Buruh Internasional',
    '06-01': 'Hari Lahir Pancasila',
    '08-17': 'Hari Kemerdekaan RI',
    '12-25': 'Hari Raya Natal',
};

function getHolidayInfo(year: number, monthIndex: number, day: number) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const nationalName =
        LIBUR_NASIONAL_2026[`${year}-${mm}-${dd}`] ??
        LIBUR_TETAP_TAHUNAN[`${mm}-${dd}`] ??
        null;

    if (nationalName) {
        return {
            isTanggalMerah: true,
            isNationalHoliday: true,
            label: nationalName,
        };
    }

    const dow = new Date(year, monthIndex, day).getDay();
    if (dow === 0 || dow === 6) {
        return {
            isTanggalMerah: true,
            isNationalHoliday: false,
            label:
                dow === 0
                    ? 'Hari Minggu (Akhir Pekan)'
                    : 'Hari Sabtu (Akhir Pekan)',
        };
    }

    return { isTanggalMerah: false, isNationalHoliday: false, label: null };
}

function getStatusBadgeClass(status: string): string {
    if (
        status === 'Hadir' ||
        status === 'Hadir Tepat' ||
        status === 'Disetujui' ||
        status === 'Disetujui Admin' ||
        status === 'Approved' ||
        status === 'approved'
    ) {
        return 'bg-emerald-50 text-emerald-700';
    }
    if (
        status === 'Ditolak' ||
        status === 'Ditolak Admin' ||
        status === 'Rejected' ||
        status === 'rejected'
    ) {
        return 'bg-red-50 text-red-700';
    }
    if (
        status === 'Terlambat' ||
        status === 'Pending Review' ||
        status === 'Pending' ||
        status === 'Menunggu ACC' ||
        status === 'pending'
    ) {
        return 'bg-amber-50 text-amber-800';
    }
    return 'bg-blue-50 text-[var(--color-accent)]';
}

function getApprovalBannerClass(status: ApprovalStatus): string {
    if (status === 'approved') {
        return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    }
    if (status === 'rejected') {
        return 'border-red-200 bg-red-50 text-red-800';
    }
    return 'border-amber-200 bg-amber-50 text-amber-900';
}

function formatClockWib(date: Date): string {
    return getWibTimeInfo(date).jamLengkapWib;
}

export default function Dashboard() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
    const [activeMenu, setActiveMenu] = useState<MenuKey>('beranda');
    const [user, setUser] = useState<User | null>(() => getSavedSessionUser());
    const [currentTime, setCurrentTime] = useState(() => new Date());

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => window.clearInterval(timer);
    }, []);

    const [allAttendance, setAllAttendance] = useState<AttendanceRecord[]>(() =>
        loadAttendanceRecords(),
    );
    const [allLeaves, setAllLeaves] = useState<LeaveRecord[]>(() =>
        loadLeaveRecords(),
    );
    const [actionNotice, setActionNotice] = useState<string | null>(null);
    const [logbookTitle, setLogbookTitle] = useState('');
    const [logbookDesc, setLogbookDesc] = useState('');

    const [leaveType, setLeaveType] = useState<'Izin' | 'Sakit'>('Izin');
    const [leaveStart, setLeaveStart] = useState('');
    const [leaveEnd, setLeaveEnd] = useState('');
    const [leaveReason, setLeaveReason] = useState('');
    const [leaveFileName, setLeaveFileName] = useState<string | null>(null);
    const leaveFileInputRef = useRef<HTMLInputElement | null>(null);

    const [calDate, setCalDate] = useState(() => {
        const initWib = getWibTimeInfo(new Date());
        return new Date(initWib.year, initWib.monthIndex, 1);
    });
    const [selectedDay, setSelectedDay] = useState<number>(
        () => getWibTimeInfo(new Date()).date,
    );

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

    useEffect(() => {
        return subscribeAttendanceSync(() => {
            setAllAttendance(loadAttendanceRecords());
            setAllLeaves(loadLeaveRecords());
        });
    }, []);

    if (user?.role === 'superadmin') {
        return (
            <DashboardSuperadmin
                onSwitchRole={() => setUser(getSavedSessionUser())}
            />
        );
    }

    if (user?.role === 'admin') {
        return (
            <DashboardAdmin
                onSwitchRole={() => setUser(getSavedSessionUser())}
            />
        );
    }

    const wibInfo = getWibTimeInfo(currentTime);
    const { sapaan, tanggalHariIni, jamMenitWib } = wibInfo;
    const todayIso = getWibDateIso(currentTime);

    const activeUserKey = normalizeUserKey(user?.username ?? 'rekal.magang');
    const activeUserName = user?.name ?? 'Asreykhal Faishin';
    const activeUserInstansi =
        (typeof user?.instansi === 'string' && user.instansi.trim()) ||
        resolveUserInstansi(activeUserKey, activeUserName);

    const userAttendance = allAttendance.filter(
        (row) => row.userKey === activeUserKey,
    );
    const userLeaves = allLeaves.filter(
        (item) => item.userKey === activeUserKey,
    );
    const todayRecord =
        userAttendance.find((row) => row.dateIso === todayIso) ?? null;
    const checkedInTime = todayRecord?.checkIn ?? null;
    const checkedOutTime =
        todayRecord && todayRecord.checkOut !== '-'
            ? todayRecord.checkOut
            : null;
    const logbookFilled = Boolean(
        todayRecord && todayRecord.logbooks.length > 0,
    );
    const isTodayRejected = todayRecord?.approvalStatus === 'rejected';

    const userLogbooks = userAttendance.flatMap((row) =>
        row.logbooks.map((entry) => ({
            id: entry.id,
            date:
                row.dateIso === todayIso
                    ? `Hari Ini (${row.dateLabel})`
                    : row.dateLabel,
            title: entry.title,
            desc: entry.desc,
            status: row.logbookStatus,
            approvalStatus: row.approvalStatus,
            reviewNote: row.reviewNote,
            reviewedBy: row.reviewedBy,
        })),
    );

    const calYear = calDate.getFullYear();
    const calMonth = calDate.getMonth();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const firstDayOffset = (new Date(calYear, calMonth, 1).getDay() + 6) % 7;
    const effectiveSelectedDay = Math.min(selectedDay, daysInMonth);

    const getDateIsoForCalDay = (day: number): string => {
        const mm = String(calMonth + 1).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        return `${calYear}-${mm}-${dd}`;
    };

    const selectedDateIso = getDateIsoForCalDay(effectiveSelectedDay);
    const selectedAttendanceRecord =
        userAttendance.find((row) => row.dateIso === selectedDateIso) ?? null;
    const selectedLeaveRecord =
        userLeaves.find(
            (item) =>
                item.approvalStatus !== 'rejected' &&
                isDateInLeaveRange(selectedDateIso, item),
        ) ?? null;

    const todayHolidayInfo = getHolidayInfo(
        wibInfo.year,
        wibInfo.monthIndex,
        wibInfo.date,
    );
    const isTodayTanggalMerah = todayHolidayInfo.isTanggalMerah;
    const selectedHolidayInfo = getHolidayInfo(
        calYear,
        calMonth,
        effectiveSelectedDay,
    );
    const isSelectedTanggalMerah = selectedHolidayInfo.isTanggalMerah;
    const canAbsenAndFillLogbook =
        !isTodayTanggalMerah && !isSelectedTanggalMerah;

    const monthNationalHolidays = Array.from(
        { length: daysInMonth },
        (_, i) => {
            const day = i + 1;
            const info = getHolidayInfo(calYear, calMonth, day);
            return info.isNationalHoliday && info.label
                ? { day, name: info.label }
                : null;
        },
    ).filter((item): item is { day: number; name: string } => item !== null);

    const getDayStatus = (day: number): DayStatus => {
        if (getHolidayInfo(calYear, calMonth, day).isTanggalMerah) {
            return 'Libur';
        }
        const dateIso = getDateIsoForCalDay(day);
        const attendance = userAttendance.find(
            (row) => row.dateIso === dateIso,
        );
        if (attendance) {
            if (attendance.status === 'Terlambat') {
                return 'Terlambat';
            }
            if (attendance.status === 'Izin' || attendance.status === 'Sakit') {
                return 'Izin';
            }
            return 'Hadir';
        }
        const leave = userLeaves.find(
            (item) =>
                item.approvalStatus !== 'rejected' &&
                isDateInLeaveRange(dateIso, item),
        );
        if (leave) {
            return 'Izin';
        }
        return null;
    };

    const handleChangeMonth = (monthDelta: number) => {
        const nextDate = new Date(calYear, calMonth + monthDelta, 1);
        const nextDaysInMonth = new Date(
            nextDate.getFullYear(),
            nextDate.getMonth() + 1,
            0,
        ).getDate();
        setCalDate(nextDate);
        setSelectedDay((prev) => Math.min(prev, nextDaysInMonth));
    };

    const handleGoToToday = () => {
        const todayWib = getWibTimeInfo(new Date());
        setCalDate(new Date(todayWib.year, todayWib.monthIndex, 1));
        setSelectedDay(todayWib.date);
    };

    const handleCheckIn = () => {
        if (isTodayTanggalMerah || (checkedInTime && !isTodayRejected)) {
            return;
        }
        const next = recordUserCheckIn({
            userKey: activeUserKey,
            userName: activeUserName,
            userInstansi: activeUserInstansi,
        });
        setAllAttendance(next);
        setActionNotice(
            'Absen masuk tercatat dan otomatis dikirim ke halaman Admin untuk ACC.',
        );
    };

    const handleAddLogbook = (e: React.FormEvent) => {
        e.preventDefault();
        if (
            !canAbsenAndFillLogbook ||
            !logbookTitle.trim() ||
            !logbookDesc.trim()
        ) {
            return;
        }
        const next = recordUserLogbookAndCheckOut({
            userKey: activeUserKey,
            userName: activeUserName,
            userInstansi: activeUserInstansi,
            title: logbookTitle,
            desc: logbookDesc,
        });
        setAllAttendance(next);
        setLogbookTitle('');
        setLogbookDesc('');
        setActionNotice(
            'Logbook dan presensi pulang tersimpan. Status menunggu ACC Admin.',
        );
    };

    const handleAddLeave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!leaveStart || !leaveReason.trim()) {
            return;
        }
        const next = submitUserLeave({
            userKey: activeUserKey,
            userName: activeUserName,
            userInstansi: activeUserInstansi,
            type: leaveType,
            startDate: leaveStart,
            endDate: leaveEnd,
            reason: leaveReason,
            fileName: leaveFileName,
        });
        setAllLeaves(next);
        setLeaveStart('');
        setLeaveEnd('');
        setLeaveReason('');
        setLeaveFileName(null);
        if (leaveFileInputRef.current) {
            leaveFileInputRef.current.value = '';
        }
        setActionNotice(
            `Pengajuan ${leaveType} terkirim ke halaman Admin untuk ACC.`,
        );
    };

    const handleLogout = () => {
        clearSessionUser();
        router.visit('/login');
    };

    const isAdminOrStaff = Boolean(user && user.role !== 'peserta');
    const roleLabel =
        ROLE_LABELS[user?.role ?? 'peserta'] ?? ROLE_LABELS.peserta;
    const selectedStatus = getDayStatus(effectiveSelectedDay);
    const isSelectedCurrentToday =
        effectiveSelectedDay === wibInfo.date &&
        calMonth === wibInfo.monthIndex &&
        calYear === wibInfo.year;

    const dailyStages = [
        {
            step: 'Tahap 1',
            title: 'Presensi Masuk',
            badge: isTodayTanggalMerah
                ? 'Libur'
                : isTodayRejected
                  ? 'Ditolak'
                  : checkedInTime
                    ? todayRecord?.approvalStatus === 'approved'
                        ? 'ACC Admin'
                        : 'Menunggu ACC'
                    : 'Belum',
            badgeClass: isTodayTanggalMerah
                ? 'bg-red-100 text-red-700'
                : isTodayRejected
                  ? 'bg-red-100 text-red-700'
                  : checkedInTime
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-600',
            cardClass: isTodayTanggalMerah
                ? 'bg-red-50/40 border-red-200'
                : isTodayRejected
                  ? 'bg-red-50/40 border-red-200'
                  : checkedInTime
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-white border-[var(--color-rule)]',
            desc: isTodayTanggalMerah
                ? 'Absensi dinonaktifkan pada tanggal merah'
                : isTodayRejected
                  ? 'Presensi ditolak Admin. Klik ulang untuk mengirim presensi masuk kembali.'
                  : checkedInTime
                    ? `Absen masuk kantor tercatat pukul ${checkedInTime}`
                    : 'Rentang masuk 07:30 - 08:00 WIB',
            isButton: false,
            showCheckInButton: true,
        },
        {
            step: 'Tahap 2',
            title: 'Jurnal Logbook',
            badge: isTodayTanggalMerah
                ? 'Libur'
                : logbookFilled
                  ? todayRecord?.approvalStatus === 'approved'
                      ? 'ACC Admin'
                      : isTodayRejected
                        ? 'Perlu Revisi'
                        : 'Menunggu ACC'
                  : 'Isi Sekarang',
            badgeClass: isTodayTanggalMerah
                ? 'bg-red-100 text-red-700 cursor-not-allowed'
                : isTodayRejected
                  ? 'bg-red-100 text-red-700'
                  : logbookFilled
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800',
            cardClass: isTodayTanggalMerah
                ? 'bg-red-50/40 border-red-200'
                : isTodayRejected
                  ? 'bg-red-50/40 border-red-200'
                  : logbookFilled
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-white border-[var(--color-rule)]',
            desc: isTodayTanggalMerah
                ? 'Pengisian logbook ditiadakan saat tanggal merah'
                : 'Isi logbook di halaman Absen Harian untuk absen pulang',
            isButton: true,
            showCheckInButton: false,
        },
        {
            step: 'Tahap 3',
            title: 'Presensi Pulang',
            badge: isTodayTanggalMerah
                ? 'Libur'
                : checkedOutTime
                  ? 'Sudah Pulang'
                  : checkedInTime
                    ? 'Isi Logbook'
                    : 'Terkunci',
            badgeClass: isTodayTanggalMerah
                ? 'bg-red-100 text-red-700'
                : checkedOutTime
                  ? 'bg-emerald-100 text-emerald-700'
                  : checkedInTime
                    ? 'bg-blue-100 text-[var(--color-accent)]'
                    : 'bg-slate-100 text-slate-700',
            cardClass: isTodayTanggalMerah
                ? 'bg-red-50/40 border-red-200'
                : checkedOutTime
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-white border-[var(--color-rule)]',
            desc: isTodayTanggalMerah
                ? 'Tidak ada jadwal pulang pada tanggal merah'
                : checkedOutTime
                  ? `Absen pulang tercatat pukul ${checkedOutTime}`
                  : 'Otomatis tercatat setelah isi logbook & tekan tombol absen',
            isButton: false,
            showCheckInButton: false,
        },
    ];

    const statsCards = [
        {
            label: 'Total Hadir',
            value: userAttendance.filter(
                (r) => r.status === 'Hadir Tepat' || r.status === 'Terlambat',
            ).length,
            unit: 'Hari',
            color: 'text-[var(--color-ink)]',
        },
        {
            label: 'Terlambat',
            value: userAttendance.filter((r) => r.status === 'Terlambat')
                .length,
            unit: 'Kali',
            color: 'text-amber-600',
        },
        {
            label: 'Izin / Sakit',
            value: userLeaves.filter((l) => l.approvalStatus !== 'rejected')
                .length,
            unit: 'Pengajuan',
            color: 'text-[var(--color-accent)]',
        },
        {
            label: 'Absen Di-ACC Admin',
            value: userAttendance.filter((r) => r.approvalStatus === 'approved')
                .length,
            unit: 'Hari',
            color: 'text-emerald-600',
        },
    ];

    const profileFields = [
        {
            label: 'Nama Lengkap',
            value: activeUserName,
        },
        { label: 'Username', value: user?.username ?? 'rekal.magang' },
        {
            label: 'Instansi / Kampus',
            value: activeUserInstansi,
        },
        {
            label: 'Email',
            value: user?.email ?? 'asreykhalracer@gmail.com',
        },
        { label: 'NIK / NIM', value: user?.nik ?? '1108041203040003' },
        { label: 'Pembimbing Lapangan', value: 'Gestyan Ramadhan, S.Tr.Stat.' },
    ];

    const isSidebarExpanded = !sidebarCollapsed;

    const handleToggleSidebar = () => {
        if (window.matchMedia('(min-width: 1024px)').matches) {
            setSidebarCollapsed((prev) => !prev);
        } else {
            setMobileOpen((prev) => !prev);
        }
    };

    return (
        <div className="app-shell" data-collapsed={sidebarCollapsed}>
            <Head
                title={`Dashboard${isAdminOrStaff ? '' : ' Peserta'}: SIMAGANG BPS Kabupaten Aceh Utara`}
            />

            {mobileOpen && (
                <div
                    className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
                    onClick={() => setMobileOpen(false)}
                    aria-hidden="true"
                />
            )}

            <div className="app-sidebar-rail">
                <aside
                    aria-label="Navigasi Utama"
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
                        ariaLabel="Menu Modul"
                        activeKey={
                            isAdminOrStaff ? 'staff-dashboard' : activeMenu
                        }
                        isExpanded={isSidebarExpanded}
                    >
                        {isAdminOrStaff ? (
                            <button
                                type="button"
                                data-tooltip="Dashboard"
                                data-active="true"
                                aria-current="page"
                                onClick={() => setMobileOpen(false)}
                                className="nav-item-animated"
                            >
                                <span className="nav-item-icon-slot">
                                    <NavIcon
                                        name="dashboard"
                                        className="nav-item-icon h-4 w-4"
                                    />
                                </span>
                                <span className="nav-item-label">
                                    Dashboard
                                </span>
                            </button>
                        ) : (
                            MENU_ITEMS.map((item) => {
                                const isActive = activeMenu === item.key;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        data-tooltip={item.label}
                                        data-active={isActive}
                                        aria-current={
                                            isActive ? 'page' : undefined
                                        }
                                        onClick={() => {
                                            setActiveMenu(item.key);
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
                            })
                        )}
                    </SidebarNavTrack>
                </div>

                <div className="sidebar-footer">
                    {user && (
                        <div className="sidebar-footer-details space-y-1">
                            <span className="sidebar-role-badge">
                                {roleLabel}
                            </span>
                            <div className="sidebar-user-name truncate pt-0.5 text-xs font-semibold">
                                {user.name}
                            </div>
                            <div className="sidebar-user-email truncate text-xs">
                                {user.email}
                            </div>
                        </div>
                    )}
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
                            {isAdminOrStaff
                                ? 'Dashboard'
                                : (MENU_ITEMS.find((m) => m.key === activeMenu)
                                      ?.label ?? 'Beranda')}
                        </h1>
                    </div>

                    {isAdminOrStaff ? (
                        user ? (
                            <span className="text-xs font-medium text-[var(--color-muted)]">
                                {user.username}
                            </span>
                        ) : null
                    ) : (
                        <div
                            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium tabular-nums ${
                                isTodayTanggalMerah
                                    ? 'border-red-200 bg-red-50 text-red-700'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            }`}
                        >
                            <span
                                className={`h-2 w-2 rounded-full ${isTodayTanggalMerah ? 'bg-red-600' : 'bg-emerald-600'}`}
                            />
                            <span>{formatClockWib(currentTime)}</span>
                            {isTodayTanggalMerah && (
                                <span className="ml-0.5 border-l border-red-200 pl-2">
                                    Tanggal Merah
                                </span>
                            )}
                        </div>
                    )}
                </header>

                {isAdminOrStaff ? (
                    <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6">
                        <div className="tab-enter space-y-5">
                            <section className="card-interactive flex flex-col justify-between gap-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 sm:flex-row sm:items-center">
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                                            Panel {roleLabel}: Dashboard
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
                                        Selamat datang di halaman {roleLabel}.
                                        Pantau kehadiran, tinjau jurnal logbook
                                        harian, dan verifikasi aktivitas peserta
                                        magang BPS Kabupaten Aceh Utara.
                                    </p>
                                </div>
                            </section>
                        </div>
                    </main>
                ) : (
                    <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 sm:p-6">
                        {actionNotice && (
                            <div
                                role="status"
                                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
                            >
                                <span>{actionNotice}</span>
                                <button
                                    type="button"
                                    onClick={() => setActionNotice(null)}
                                    className="shrink-0 rounded px-2 py-0.5 font-semibold text-emerald-900 underline hover:bg-emerald-100"
                                >
                                    Tutup
                                </button>
                            </div>
                        )}

                        {activeMenu === 'beranda' && (
                            <div className="tab-enter space-y-5">
                                <section className="card-interactive flex flex-col justify-between gap-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 sm:flex-row sm:items-center">
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                                                Panel Peserta Magang: Beranda
                                            </span>
                                            <span className="text-xs font-medium text-[var(--color-muted)]">
                                                {tanggalHariIni}, {jamMenitWib}
                                            </span>
                                            {isTodayTanggalMerah && (
                                                <span className="inline-block rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                                                    Tanggal Merah
                                                </span>
                                            )}
                                        </div>
                                        <h2 className="!max-w-none text-xl font-bold text-[var(--color-ink)] sm:text-2xl sm:whitespace-nowrap">
                                            {sapaan}, {activeUserName}
                                        </h2>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            {isTodayTanggalMerah
                                                ? `Hari Libur (${todayHolidayInfo.label ?? 'Tanggal Merah'}). Peserta tidak dapat melakukan absensi hari ini.`
                                                : 'Selamat datang di halaman Beranda Peserta. Pembimbing: Gestyan Ramadhan, S.Tr.Stat. | Jam Kerja: 07:30 - 16:00 WIB.'}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={isTodayTanggalMerah}
                                            onClick={() =>
                                                setActiveMenu('absen-harian')
                                            }
                                            className={`btn-press shrink-0 rounded-lg px-4 py-2.5 text-sm font-semibold ${
                                                isTodayTanggalMerah
                                                    ? 'cursor-not-allowed border border-red-200 bg-red-50 text-red-700'
                                                    : 'cursor-pointer bg-[var(--color-accent)] text-white hover:bg-blue-800'
                                            }`}
                                        >
                                            {isTodayTanggalMerah
                                                ? 'Hari Libur (Tidak Ada Absen)'
                                                : isTodayRejected
                                                  ? 'Perbaiki Absen & Logbook'
                                                  : checkedOutTime
                                                    ? 'Presensi Hari Ini Selesai'
                                                    : checkedInTime
                                                      ? 'Isi Logbook & Absen Pulang'
                                                      : 'Isi Absen Harian'}
                                        </button>
                                    </div>
                                </section>

                                {todayRecord && (
                                    <section
                                        aria-label="Status ACC Presensi Hari Ini"
                                        className={`flex flex-col justify-between gap-2 rounded-xl border px-4 py-3 text-xs sm:flex-row sm:items-center ${getApprovalBannerClass(todayRecord.approvalStatus)}`}
                                    >
                                        <div className="space-y-0.5">
                                            <div className="font-semibold">
                                                Status ACC Hari Ini:{' '}
                                                {getApprovalLabel(
                                                    todayRecord.approvalStatus,
                                                )}
                                            </div>
                                            <div>
                                                {todayRecord.approvalStatus ===
                                                'pending'
                                                    ? 'Data presensi hari ini sudah masuk ke halaman Admin dan sedang menunggu verifikasi.'
                                                    : `${todayRecord.reviewedBy ?? 'Admin'} (${todayRecord.reviewedAt ?? todayRecord.updatedAt})${todayRecord.reviewNote ? `: ${todayRecord.reviewNote}` : ''}`}
                                            </div>
                                        </div>
                                        {isTodayRejected && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setActiveMenu(
                                                        'absen-harian',
                                                    )
                                                }
                                                className="console-btn console-btn--sm shrink-0 bg-white"
                                            >
                                                Revisi Logbook
                                            </button>
                                        )}
                                    </section>
                                )}

                                <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                    {dailyStages.map((stage) => (
                                        <div
                                            key={stage.step}
                                            className={`card-interactive flex flex-col justify-between space-y-2 rounded-xl border p-4 ${stage.cardClass}`}
                                        >
                                            <div className="space-y-1.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-semibold text-[var(--color-muted)]">
                                                        {stage.step}
                                                    </span>
                                                    {stage.isButton ? (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isTodayTanggalMerah
                                                            }
                                                            onClick={() =>
                                                                setActiveMenu(
                                                                    'absen-harian',
                                                                )
                                                            }
                                                            className={`btn-press rounded-md px-2 py-0.5 text-[11px] font-medium ${stage.badgeClass}`}
                                                        >
                                                            {stage.badge}
                                                        </button>
                                                    ) : (
                                                        <span
                                                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${stage.badgeClass}`}
                                                        >
                                                            {stage.badge}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-sm font-semibold">
                                                    {stage.title}
                                                </div>
                                                <div className="text-xs text-[var(--color-muted)]">
                                                    {stage.desc}
                                                </div>
                                            </div>
                                            {stage.showCheckInButton && (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        isTodayTanggalMerah ||
                                                        (Boolean(
                                                            checkedInTime,
                                                        ) &&
                                                            !isTodayRejected)
                                                    }
                                                    onClick={handleCheckIn}
                                                    className={`btn-press w-full rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                                        isTodayTanggalMerah
                                                            ? 'cursor-not-allowed bg-red-100 text-red-700'
                                                            : isTodayRejected
                                                              ? 'bg-red-700 text-white hover:bg-red-800'
                                                              : checkedInTime
                                                                ? 'cursor-default bg-emerald-700 text-white'
                                                                : 'bg-[var(--color-accent)] text-white hover:bg-blue-800'
                                                    }`}
                                                >
                                                    {isTodayTanggalMerah
                                                        ? 'Tanggal Merah (Libur)'
                                                        : isTodayRejected
                                                          ? 'Ajukan Ulang Absen Masuk'
                                                          : checkedInTime
                                                            ? `Sudah Absen Masuk (${checkedInTime})`
                                                            : 'Absen Masuk'}
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </section>

                                <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                                    {statsCards.map((stat) => (
                                        <div
                                            key={stat.label}
                                            className="card-interactive space-y-1 rounded-xl border border-[var(--color-rule)] bg-white p-4"
                                        >
                                            <div className="text-xs text-[var(--color-muted)]">
                                                {stat.label}
                                            </div>
                                            <div
                                                className={`text-2xl font-bold tabular-nums ${stat.color}`}
                                            >
                                                {stat.value}{' '}
                                                <span className="text-xs font-normal text-[var(--color-muted)]">
                                                    {stat.unit}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </section>

                                <section className="card-interactive overflow-hidden rounded-xl border border-[var(--color-rule)] bg-white">
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] px-5 py-4">
                                        <h3 className="text-sm font-semibold">
                                            Aktivitas Presensi Terbaru
                                        </h3>
                                        <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                            Terhubung dengan Admin
                                        </span>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="border-b border-[var(--color-rule)] bg-slate-50 text-xs text-[var(--color-muted)]">
                                                <tr>
                                                    <th className="px-5 py-3 font-semibold">
                                                        Tanggal
                                                    </th>
                                                    <th className="px-5 py-3 font-semibold">
                                                        Jam Masuk
                                                    </th>
                                                    <th className="px-5 py-3 font-semibold">
                                                        Jam Pulang
                                                    </th>
                                                    <th className="px-5 py-3 font-semibold">
                                                        Status
                                                    </th>
                                                    <th className="px-5 py-3 font-semibold">
                                                        Logbook
                                                    </th>
                                                    <th className="px-5 py-3 font-semibold">
                                                        Status ACC Admin
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[var(--color-rule)]">
                                                {userAttendance.length === 0 ? (
                                                    <tr>
                                                        <td
                                                            colSpan={6}
                                                            className="px-5 py-8 text-center text-xs text-[var(--color-muted)]"
                                                        >
                                                            Belum ada riwayat
                                                            presensi. Klik
                                                            tombol Absen Masuk
                                                            di atas untuk mulai
                                                            mencatat kehadiran.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    userAttendance.map(
                                                        (row) => (
                                                            <tr
                                                                key={row.id}
                                                                className="transition-colors hover:bg-slate-50/70"
                                                            >
                                                                <td className="px-5 py-3.5 font-medium">
                                                                    {row.dateIso ===
                                                                    todayIso
                                                                        ? `Hari Ini (${row.dateLabel})`
                                                                        : row.dateLabel}
                                                                </td>
                                                                <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                                                                    {
                                                                        row.checkIn
                                                                    }
                                                                </td>
                                                                <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                                                                    {
                                                                        row.checkOut
                                                                    }
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    <span
                                                                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(row.status)}`}
                                                                    >
                                                                        {
                                                                            row.status
                                                                        }
                                                                    </span>
                                                                </td>
                                                                <td className="px-5 py-3.5 text-xs font-medium text-[var(--color-accent)]">
                                                                    {
                                                                        row.logbookStatus
                                                                    }
                                                                </td>
                                                                <td className="px-5 py-3.5">
                                                                    <div className="space-y-1">
                                                                        <span
                                                                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(row.approvalStatus)}`}
                                                                        >
                                                                            {getApprovalLabel(
                                                                                row.approvalStatus,
                                                                            )}
                                                                        </span>
                                                                        {row.reviewNote && (
                                                                            <div className="max-w-xs text-[11px] text-[var(--color-muted)]">
                                                                                {
                                                                                    row.reviewNote
                                                                                }
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ),
                                                    )
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            </div>
                        )}

                        {activeMenu === 'absen-harian' && (
                            <div className="tab-enter space-y-5">
                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                                    <section className="card-interactive space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 lg:col-span-8">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <h2 className="text-base font-bold">
                                                    Kalender Absen Harian
                                                </h2>
                                                <p className="text-xs text-[var(--color-muted)]">
                                                    {NAMA_BULAN[calMonth]}{' '}
                                                    {calYear}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleChangeMonth(-1)
                                                    }
                                                    className="console-btn console-btn--sm"
                                                >
                                                    Sebelumnya
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleGoToToday}
                                                    className="console-btn console-btn--sm"
                                                >
                                                    Hari Ini
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleChangeMonth(1)
                                                    }
                                                    className="console-btn console-btn--sm"
                                                >
                                                    Berikutnya
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-7 gap-1.5 border-b border-[var(--color-rule)] pb-1 text-center text-xs font-semibold text-[var(--color-muted)]">
                                            {HARI_KALENDER.map((h, idx) => (
                                                <div
                                                    key={h}
                                                    className={
                                                        idx >= 5
                                                            ? 'text-red-700'
                                                            : ''
                                                    }
                                                >
                                                    {h}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-7 gap-1.5">
                                            {Array.from({
                                                length: firstDayOffset,
                                            }).map((_, i) => (
                                                <div
                                                    key={`empty-${i}`}
                                                    className="h-14 rounded-lg bg-slate-50/50"
                                                />
                                            ))}
                                            {Array.from({
                                                length: daysInMonth,
                                            }).map((_, i) => {
                                                const day = i + 1;
                                                const status =
                                                    getDayStatus(day);
                                                const dayHoliday =
                                                    getHolidayInfo(
                                                        calYear,
                                                        calMonth,
                                                        day,
                                                    );
                                                const isToday =
                                                    day === wibInfo.date &&
                                                    calMonth ===
                                                        wibInfo.monthIndex &&
                                                    calYear === wibInfo.year;
                                                const isSelected =
                                                    day ===
                                                    effectiveSelectedDay;

                                                return (
                                                    <button
                                                        key={day}
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedDay(day)
                                                        }
                                                        title={
                                                            dayHoliday.label ??
                                                            undefined
                                                        }
                                                        className={`btn-press flex h-14 flex-col items-start justify-between rounded-lg border p-1.5 text-left ${
                                                            isSelected
                                                                ? dayHoliday.isTanggalMerah
                                                                    ? 'border-red-500 bg-red-50'
                                                                    : 'border-[var(--color-accent)] bg-[var(--color-accent-soft)]'
                                                                : dayHoliday.isTanggalMerah
                                                                  ? 'border-red-200/80 bg-red-50/40 hover:bg-red-50'
                                                                  : 'border-[var(--color-rule)] bg-white hover:bg-slate-50'
                                                        }`}
                                                    >
                                                        <span
                                                            className={`text-xs font-semibold ${
                                                                isToday
                                                                    ? dayHoliday.isTanggalMerah
                                                                        ? 'rounded bg-red-700 px-1.5 py-0.5 text-white'
                                                                        : 'rounded bg-[var(--color-accent)] px-1.5 py-0.5 text-white'
                                                                    : dayHoliday.isTanggalMerah
                                                                      ? 'text-red-700'
                                                                      : 'text-[var(--color-ink)]'
                                                            }`}
                                                        >
                                                            {day}
                                                        </span>
                                                        {dayHoliday.isTanggalMerah ? (
                                                            <span className="py-0.2 max-w-full truncate rounded bg-red-100 px-1.5 text-[10px] font-medium text-red-700">
                                                                {dayHoliday.isNationalHoliday
                                                                    ? 'Tgl Merah'
                                                                    : 'Libur'}
                                                            </span>
                                                        ) : (
                                                            status && (
                                                                <span
                                                                    className={`py-0.2 rounded px-1.5 text-[10px] font-medium ${getStatusBadgeClass(status)}`}
                                                                >
                                                                    {status}
                                                                </span>
                                                            )
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <div className="space-y-2 border-t border-[var(--color-rule)] pt-2">
                                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-muted)]">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />{' '}
                                                    Hadir
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />{' '}
                                                    Terlambat
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />{' '}
                                                    Izin
                                                </span>
                                                <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                                                    <span className="h-2.5 w-2.5 rounded-sm bg-red-600" />{' '}
                                                    Tanggal Merah / Libur (Tidak
                                                    Dapat Absen)
                                                </span>
                                            </div>
                                            {monthNationalHolidays.length >
                                                0 && (
                                                <div className="space-y-1 rounded-lg border border-red-100 bg-red-50/70 px-3 py-2 text-xs text-red-700">
                                                    <div className="font-semibold">
                                                        Hari Libur Nasional /
                                                        Cuti Bersama Bulan Ini:
                                                    </div>
                                                    <ul className="list-inside list-disc space-y-0.5">
                                                        {monthNationalHolidays.map(
                                                            (h) => (
                                                                <li key={h.day}>
                                                                    {h.day}{' '}
                                                                    {
                                                                        NAMA_BULAN[
                                                                            calMonth
                                                                        ]
                                                                    }{' '}
                                                                    {calYear}:{' '}
                                                                    {h.name}
                                                                </li>
                                                            ),
                                                        )}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    </section>

                                    <section className="card-interactive h-fit space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 lg:col-span-4">
                                        <h3 className="text-base font-bold">
                                            Detail Tanggal{' '}
                                            {effectiveSelectedDay}{' '}
                                            {NAMA_BULAN[calMonth]} {calYear}
                                        </h3>

                                        {selectedHolidayInfo.isTanggalMerah ||
                                        selectedStatus === 'Libur' ? (
                                            <div className="space-y-3">
                                                <span className="inline-block rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                                                    Tanggal Merah / Hari Libur
                                                </span>
                                                <p className="text-sm font-medium text-[var(--color-ink)]">
                                                    {selectedHolidayInfo.label ??
                                                        'Akhir pekan / Hari libur kerja.'}
                                                </p>
                                                <div className="rounded-lg border border-red-200 bg-red-50/80 px-3 py-2.5 text-xs text-red-700">
                                                    Peserta tidak dapat
                                                    melakukan absen pada tanggal
                                                    merah. Pengisian jurnal
                                                    logbook tidak tersedia.
                                                </div>
                                            </div>
                                        ) : isTodayTanggalMerah ? (
                                            <div className="space-y-3">
                                                {selectedStatus && (
                                                    <div className="flex justify-between border-b border-[var(--color-rule)] py-2 text-sm">
                                                        <span className="text-[var(--color-muted)]">
                                                            Status Tanggal
                                                        </span>
                                                        <span className="font-semibold">
                                                            {selectedStatus}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="rounded-lg border border-red-200 bg-red-50/80 px-3 py-2.5 text-xs text-red-700">
                                                    Hari ini ({tanggalHariIni})
                                                    adalah tanggal merah (
                                                    {todayHolidayInfo.label}).
                                                    Peserta tidak dapat
                                                    melakukan absen hari ini.
                                                </div>
                                            </div>
                                        ) : !selectedStatus ? (
                                            <p className="text-sm text-[var(--color-muted)]">
                                                {isSelectedCurrentToday
                                                    ? 'Belum melakukan absen hari ini. Isi jurnal logbook di bawah untuk mencatat kehadiran.'
                                                    : 'Belum ada data presensi untuk tanggal ini.'}
                                            </p>
                                        ) : selectedAttendanceRecord ? (
                                            <div className="space-y-3 text-sm">
                                                <div className="flex justify-between border-b border-[var(--color-rule)] py-2">
                                                    <span className="text-[var(--color-muted)]">
                                                        Status
                                                    </span>
                                                    <span className="font-semibold">
                                                        {
                                                            selectedAttendanceRecord.status
                                                        }
                                                    </span>
                                                </div>
                                                <div className="flex justify-between border-b border-[var(--color-rule)] py-2">
                                                    <span className="text-[var(--color-muted)]">
                                                        Jam Masuk
                                                    </span>
                                                    <span className="font-medium tabular-nums">
                                                        {
                                                            selectedAttendanceRecord.checkIn
                                                        }
                                                    </span>
                                                </div>
                                                <div className="flex justify-between border-b border-[var(--color-rule)] py-2">
                                                    <span className="text-[var(--color-muted)]">
                                                        Jam Pulang
                                                    </span>
                                                    <span className="font-medium tabular-nums">
                                                        {selectedAttendanceRecord.checkOut !==
                                                        '-'
                                                            ? selectedAttendanceRecord.checkOut
                                                            : 'Belum Absen Pulang'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2 py-2">
                                                    <span className="text-[var(--color-muted)]">
                                                        Status ACC Admin
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(selectedAttendanceRecord.approvalStatus)}`}
                                                    >
                                                        {getApprovalLabel(
                                                            selectedAttendanceRecord.approvalStatus,
                                                        )}
                                                    </span>
                                                </div>
                                                {selectedAttendanceRecord.reviewedBy && (
                                                    <div className="rounded-lg border border-[var(--color-rule)] bg-slate-50 px-3 py-2 text-xs text-slate-600">
                                                        <div>
                                                            Verifikator:{' '}
                                                            <strong className="font-semibold text-[var(--color-ink)]">
                                                                {
                                                                    selectedAttendanceRecord.reviewedBy
                                                                }
                                                            </strong>
                                                        </div>
                                                        {selectedAttendanceRecord.reviewNote && (
                                                            <div className="pt-0.5">
                                                                Catatan:{' '}
                                                                {
                                                                    selectedAttendanceRecord.reviewNote
                                                                }
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        ) : selectedLeaveRecord ? (
                                            <div className="space-y-3 text-sm">
                                                <div className="flex justify-between border-b border-[var(--color-rule)] py-2">
                                                    <span className="text-[var(--color-muted)]">
                                                        Jenis
                                                    </span>
                                                    <span className="font-semibold">
                                                        {
                                                            selectedLeaveRecord.type
                                                        }
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between gap-2 border-b border-[var(--color-rule)] py-2">
                                                    <span className="text-[var(--color-muted)]">
                                                        Status ACC Admin
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(selectedLeaveRecord.approvalStatus)}`}
                                                    >
                                                        {getApprovalLabel(
                                                            selectedLeaveRecord.approvalStatus,
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-600">
                                                    Alasan:{' '}
                                                    {selectedLeaveRecord.reason}
                                                </p>
                                                {selectedLeaveRecord.reviewNote && (
                                                    <div className="rounded-lg border border-[var(--color-rule)] bg-slate-50 px-3 py-2 text-xs text-slate-600">
                                                        Catatan Admin:{' '}
                                                        {
                                                            selectedLeaveRecord.reviewNote
                                                        }
                                                    </div>
                                                )}
                                            </div>
                                        ) : null}
                                    </section>
                                </div>

                                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                                    {canAbsenAndFillLogbook && (
                                        <section className="card-interactive h-fit space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 lg:col-span-5">
                                            <div className="flex items-center justify-between gap-2">
                                                <h2 className="text-base font-bold">
                                                    Isi Jurnal Logbook
                                                </h2>
                                                {todayRecord ? (
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(todayRecord.approvalStatus)}`}
                                                    >
                                                        {getApprovalLabel(
                                                            todayRecord.approvalStatus,
                                                        )}
                                                    </span>
                                                ) : null}
                                            </div>
                                            {isTodayRejected && todayRecord ? (
                                                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                                                    Absen hari ini ditolak oleh{' '}
                                                    <span className="font-semibold">
                                                        {todayRecord.reviewedBy ??
                                                            'Admin'}
                                                    </span>
                                                    {todayRecord.reviewNote
                                                        ? `: ${todayRecord.reviewNote}`
                                                        : '.'}{' '}
                                                    Kirim ulang logbook untuk
                                                    mengajukan ACC kembali.
                                                </div>
                                            ) : checkedOutTime ? (
                                                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                                                    Anda sudah mengisi logbook
                                                    dan tercatat{' '}
                                                    <span className="font-semibold">
                                                        Absen Pulang
                                                    </span>{' '}
                                                    pada pukul{' '}
                                                    <span className="font-semibold">
                                                        {checkedOutTime}
                                                    </span>{' '}
                                                    (Masuk: {checkedInTime}).
                                                </div>
                                            ) : checkedInTime ? (
                                                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-[var(--color-accent)]">
                                                    Anda sudah absen masuk pukul{' '}
                                                    <span className="font-semibold">
                                                        {checkedInTime}
                                                    </span>
                                                    . Isi logbook lalu tekan
                                                    tombol di bawah untuk{' '}
                                                    <span className="font-semibold">
                                                        Absen Pulang
                                                    </span>
                                                    .
                                                </div>
                                            ) : (
                                                <p className="text-xs text-[var(--color-muted)]">
                                                    Isi jurnal logbook dan tekan
                                                    tombol di bawah untuk
                                                    menyimpan logbook sekaligus
                                                    mencatat Absen Pulang.
                                                </p>
                                            )}
                                            <form
                                                onSubmit={handleAddLogbook}
                                                className="space-y-3"
                                            >
                                                <div className="space-y-1">
                                                    <label
                                                        htmlFor="logbook-title"
                                                        className="console-label block"
                                                    >
                                                        Judul Kegiatan
                                                    </label>
                                                    <input
                                                        id="logbook-title"
                                                        type="text"
                                                        required
                                                        value={logbookTitle}
                                                        onChange={(e) =>
                                                            setLogbookTitle(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Contoh: Entri Data Survei"
                                                        className="console-input"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label
                                                        htmlFor="logbook-desc"
                                                        className="console-label block"
                                                    >
                                                        Deskripsi Aktivitas
                                                    </label>
                                                    <textarea
                                                        id="logbook-desc"
                                                        required
                                                        rows={4}
                                                        value={logbookDesc}
                                                        onChange={(e) =>
                                                            setLogbookDesc(
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Jelaskan kegiatan yang dilakukan hari ini..."
                                                        className="console-input py-2.5"
                                                    />
                                                </div>
                                                <button
                                                    type="submit"
                                                    className="console-btn console-btn--primary w-full"
                                                >
                                                    {isTodayRejected
                                                        ? 'Kirim Ulang Logbook & Ajukan ACC'
                                                        : checkedOutTime
                                                          ? 'Tambah Logbook (Sudah Absen Pulang)'
                                                          : 'Simpan Logbook & Absen Pulang'}
                                                </button>
                                            </form>
                                        </section>
                                    )}

                                    <section
                                        className={`${
                                            canAbsenAndFillLogbook
                                                ? 'lg:col-span-7'
                                                : 'lg:col-span-12'
                                        } card-interactive space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5`}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h2 className="text-base font-bold">
                                                Riwayat Logbook
                                            </h2>
                                            <span className="text-xs text-[var(--color-muted)]">
                                                Status otomatis mengikuti ACC
                                                Admin
                                            </span>
                                        </div>
                                        {userLogbooks.length === 0 ? (
                                            <p className="rounded-lg border border-dashed border-[var(--color-rule)] px-4 py-6 text-center text-xs text-[var(--color-muted)]">
                                                Belum ada catatan logbook. Isi
                                                formulir di samping untuk
                                                mencatat aktivitas harian Anda.
                                            </p>
                                        ) : (
                                            <div className="space-y-3">
                                                {userLogbooks.map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="card-interactive space-y-1.5 rounded-lg border border-[var(--color-rule)] p-4"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="text-sm font-semibold">
                                                                {item.title}
                                                            </span>
                                                            <span
                                                                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeClass(item.status)}`}
                                                            >
                                                                {item.status}
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-[var(--color-muted)]">
                                                            {item.date}
                                                        </div>
                                                        <p className="text-sm text-slate-600">
                                                            {item.desc}
                                                        </p>
                                                        {item.reviewNote && (
                                                            <div className="rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                                                                Catatan Admin (
                                                                {item.reviewedBy ??
                                                                    'Admin'}
                                                                ):{' '}
                                                                {
                                                                    item.reviewNote
                                                                }
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </section>
                                </div>
                            </div>
                        )}

                        {activeMenu === 'izin' && (
                            <div className="tab-enter grid grid-cols-1 gap-5 lg:grid-cols-12">
                                <section className="card-interactive h-fit space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 lg:col-span-5">
                                    <h2 className="text-base font-bold">
                                        Ajukan Izin / Sakit
                                    </h2>
                                    <form
                                        onSubmit={handleAddLeave}
                                        className="space-y-3"
                                    >
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="leave-type"
                                                className="console-label block"
                                            >
                                                Jenis Pengajuan
                                            </label>
                                            <select
                                                id="leave-type"
                                                value={leaveType}
                                                onChange={(e) =>
                                                    setLeaveType(
                                                        e.target.value as
                                                            | 'Izin'
                                                            | 'Sakit',
                                                    )
                                                }
                                                className="console-input"
                                            >
                                                <option value="Izin">
                                                    Izin
                                                </option>
                                                <option value="Sakit">
                                                    Sakit
                                                </option>
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="space-y-1">
                                                <label
                                                    htmlFor="leave-start"
                                                    className="console-label block"
                                                >
                                                    Tanggal Mulai
                                                </label>
                                                <input
                                                    id="leave-start"
                                                    type="date"
                                                    required
                                                    value={leaveStart}
                                                    onChange={(e) =>
                                                        setLeaveStart(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="console-input"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label
                                                    htmlFor="leave-end"
                                                    className="console-label block"
                                                >
                                                    Tanggal Selesai
                                                </label>
                                                <input
                                                    id="leave-end"
                                                    type="date"
                                                    value={leaveEnd}
                                                    onChange={(e) =>
                                                        setLeaveEnd(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="console-input"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label
                                                htmlFor="leave-reason"
                                                className="console-label block"
                                            >
                                                Alasan
                                            </label>
                                            <textarea
                                                id="leave-reason"
                                                required
                                                rows={3}
                                                value={leaveReason}
                                                onChange={(e) =>
                                                    setLeaveReason(
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Tuliskan alasan pengajuan..."
                                                className="console-input py-2.5"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label
                                                htmlFor="leave-file-upload"
                                                className="console-label block"
                                            >
                                                Bukti Dokumen (PDF/JPG/PNG)
                                            </label>
                                            <input
                                                ref={leaveFileInputRef}
                                                id="leave-file-upload"
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) =>
                                                    setLeaveFileName(
                                                        e.target.files?.[0]
                                                            ?.name ?? null,
                                                    )
                                                }
                                                className="sr-only"
                                            />
                                            <div className="flex items-center gap-2.5 rounded-lg border border-[var(--color-rule)] bg-slate-50/60 px-2.5 py-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        leaveFileInputRef.current?.click()
                                                    }
                                                    className="console-btn console-btn--sm shrink-0 border border-[var(--color-rule)] bg-white text-[var(--color-accent)] hover:border-blue-300 hover:bg-[var(--color-accent-soft)]"
                                                >
                                                    <svg
                                                        className="h-3.5 w-3.5"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        aria-hidden="true"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                                                        />
                                                    </svg>
                                                    Upload File
                                                </button>
                                                <span className="flex-1 truncate text-xs text-[var(--color-muted)]">
                                                    {leaveFileName ??
                                                        'Belum ada file dipilih'}
                                                </span>
                                                {leaveFileName && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setLeaveFileName(
                                                                null,
                                                            );
                                                            if (
                                                                leaveFileInputRef.current
                                                            ) {
                                                                leaveFileInputRef.current.value =
                                                                    '';
                                                            }
                                                        }}
                                                        aria-label="Hapus file terpilih"
                                                        className="shrink-0 cursor-pointer rounded px-1.5 py-0.5 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700"
                                                    >
                                                        Hapus
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            type="submit"
                                            className="console-btn console-btn--primary w-full"
                                        >
                                            Kirim Pengajuan
                                        </button>
                                    </form>
                                </section>

                                <section className="card-interactive space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 lg:col-span-7">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h2 className="text-base font-bold">
                                            Riwayat Pengajuan
                                        </h2>
                                        <span className="text-xs text-[var(--color-muted)]">
                                            Verifikasi langsung oleh Admin
                                        </span>
                                    </div>
                                    {userLeaves.length === 0 ? (
                                        <p className="rounded-lg border border-dashed border-[var(--color-rule)] px-4 py-6 text-center text-xs text-[var(--color-muted)]">
                                            Belum ada pengajuan izin atau sakit.
                                        </p>
                                    ) : (
                                        <div className="space-y-3">
                                            {userLeaves.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="card-interactive space-y-2 rounded-lg border border-[var(--color-rule)] p-4"
                                                >
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="space-y-1">
                                                            <div className="text-sm font-semibold">
                                                                {item.type}:{' '}
                                                                {item.range}
                                                            </div>
                                                            <p className="text-xs text-slate-600">
                                                                {item.reason}
                                                            </p>
                                                            {item.fileName && (
                                                                <div className="text-[11px] text-[var(--color-muted)]">
                                                                    Lampiran:{' '}
                                                                    {
                                                                        item.fileName
                                                                    }
                                                                </div>
                                                            )}
                                                        </div>
                                                        <span
                                                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadgeClass(item.approvalStatus)}`}
                                                        >
                                                            {getApprovalLabel(
                                                                item.approvalStatus,
                                                            )}
                                                        </span>
                                                    </div>
                                                    {item.reviewedBy && (
                                                        <div className="rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                                                            <div>
                                                                Diperiksa oleh{' '}
                                                                <strong className="font-semibold text-[var(--color-ink)]">
                                                                    {
                                                                        item.reviewedBy
                                                                    }
                                                                </strong>
                                                                {item.reviewedAt
                                                                    ? ` (${item.reviewedAt})`
                                                                    : ''}
                                                            </div>
                                                            {item.reviewNote && (
                                                                <div className="pt-0.5">
                                                                    Catatan:{' '}
                                                                    {
                                                                        item.reviewNote
                                                                    }
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </section>
                            </div>
                        )}

                        {activeMenu === 'profil' && (
                            <div className="tab-enter grid grid-cols-1 gap-5 lg:grid-cols-12">
                                <section className="card-interactive space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 lg:col-span-7">
                                    <h2 className="text-base font-bold">
                                        Informasi Profil Peserta
                                    </h2>
                                    <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                                        {profileFields.map((field) => (
                                            <div key={field.label}>
                                                <div className="text-xs text-[var(--color-muted)]">
                                                    {field.label}
                                                </div>
                                                <div className="font-medium">
                                                    {field.value}
                                                </div>
                                            </div>
                                        ))}
                                        <div>
                                            <div className="text-xs text-[var(--color-muted)]">
                                                Status Akun
                                            </div>
                                            <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                                Approved (Aktif)
                                            </span>
                                        </div>
                                    </div>
                                </section>

                                <section className="card-interactive flex flex-col justify-between space-y-6 rounded-xl bg-[var(--color-accent)] p-5 text-white lg:col-span-5">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <img
                                                src="/logo_bps.png"
                                                alt="Logo BPS"
                                                width={24}
                                                height={24}
                                                className="h-6 w-6 object-contain"
                                            />
                                            <div>
                                                <div className="text-xs font-semibold text-white">
                                                    KARTU ID MAGANG
                                                </div>
                                                <div className="text-[11px] text-blue-100">
                                                    BPS Kabupaten Aceh Utara
                                                </div>
                                            </div>
                                        </div>
                                        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[var(--color-accent)]">
                                            AKTIF
                                        </span>
                                    </div>

                                    <div className="space-y-1">
                                        <div className="text-lg font-bold">
                                            {activeUserName}
                                        </div>
                                        <div className="text-xs text-blue-100">
                                            {activeUserInstansi}
                                        </div>
                                        <div className="text-[11px] text-blue-100/90">
                                            {roleLabel}
                                        </div>
                                    </div>
                                </section>
                            </div>
                        )}
                    </main>
                )}
            </div>
        </div>
    );
}
