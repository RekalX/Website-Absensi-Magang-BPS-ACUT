import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
    type ApprovalStatus,
    type AttendanceRecord,
    countPendingApprovals,
    getApprovalLabel,
    type LeaveRecord,
    loadAttendanceRecords,
    loadLeaveRecords,
    reviewAttendanceRecord,
    reviewLeaveRecord,
    subscribeAttendanceSync,
} from '@/lib/attendance';

type AccTabKey = 'absen' | 'izin';
type FilterStatusKey = 'all' | ApprovalStatus;

export interface AccAbsenWorkspaceProps {
    reviewerName: string;
}

function getApprovalBadgeClass(status: ApprovalStatus): string {
    if (status === 'approved') {
        return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    }
    if (status === 'rejected') {
        return 'border-red-200 bg-red-50 text-red-700';
    }
    return 'border-amber-200 bg-amber-50 text-amber-800';
}

function getAttendanceStatusBadgeClass(status: string): string {
    if (status === 'Hadir Tepat') {
        return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'Terlambat') {
        return 'bg-amber-50 text-amber-800';
    }
    return 'bg-blue-50 text-[var(--color-accent)]';
}

export default function AccAbsenWorkspace({
    reviewerName,
}: AccAbsenWorkspaceProps) {
    const [activeTab, setActiveTab] = useState<AccTabKey>('absen');
    const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>(
        () => loadAttendanceRecords(),
    );
    const [leaveList, setLeaveList] = useState<LeaveRecord[]>(() =>
        loadLeaveRecords(),
    );
    const [statusFilter, setStatusFilter] = useState<FilterStatusKey>('all');
    const [dateFilter, setDateFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeRejectId, setActiveRejectId] = useState<string | null>(null);
    const [rejectNote, setRejectNote] = useState('');
    const [rejectError, setRejectError] = useState('');
    const [toastMessage, setToastMessage] = useState<string | null>(null);

    useEffect(() => {
        return subscribeAttendanceSync(() => {
            setAttendanceList(loadAttendanceRecords());
            setLeaveList(loadLeaveRecords());
        });
    }, []);

    const { attendancePending, leavePending } = useMemo(
        () => countPendingApprovals(attendanceList, leaveList),
        [attendanceList, leaveList],
    );

    const activeStats = useMemo(() => {
        const source = activeTab === 'absen' ? attendanceList : leaveList;
        return {
            total: source.length,
            pending: source.filter((item) => item.approvalStatus === 'pending')
                .length,
            approved: source.filter(
                (item) => item.approvalStatus === 'approved',
            ).length,
            rejected: source.filter(
                (item) => item.approvalStatus === 'rejected',
            ).length,
        };
    }, [activeTab, attendanceList, leaveList]);

    const filteredAttendance = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return attendanceList.filter((item) => {
            if (
                statusFilter !== 'all' &&
                item.approvalStatus !== statusFilter
            ) {
                return false;
            }
            if (dateFilter && item.dateIso !== dateFilter) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                item.userName.toLowerCase().includes(q) ||
                item.userKey.toLowerCase().includes(q) ||
                item.userInstansi.toLowerCase().includes(q) ||
                item.dateLabel.toLowerCase().includes(q)
            );
        });
    }, [attendanceList, statusFilter, dateFilter, searchQuery]);

    const filteredLeaves = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return leaveList.filter((item) => {
            if (
                statusFilter !== 'all' &&
                item.approvalStatus !== statusFilter
            ) {
                return false;
            }
            if (
                dateFilter &&
                !(dateFilter >= item.startDate && dateFilter <= item.endDate)
            ) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                item.userName.toLowerCase().includes(q) ||
                item.userKey.toLowerCase().includes(q) ||
                item.userInstansi.toLowerCase().includes(q) ||
                item.reason.toLowerCase().includes(q) ||
                item.type.toLowerCase().includes(q)
            );
        });
    }, [leaveList, statusFilter, dateFilter, searchQuery]);

    const hasActiveFilters =
        statusFilter !== 'all' ||
        Boolean(dateFilter) ||
        Boolean(searchQuery.trim());

    const handleResetFilters = () => {
        setStatusFilter('all');
        setDateFilter('');
        setSearchQuery('');
    };

    const handleApproveAttendance = (record: AttendanceRecord) => {
        const next = reviewAttendanceRecord({
            id: record.id,
            decision: 'approved',
            reviewerName,
            note: 'Presensi disetujui Admin.',
        });
        setAttendanceList(next);
        if (activeRejectId === record.id) {
            setActiveRejectId(null);
            setRejectNote('');
            setRejectError('');
        }
        setToastMessage(
            `Absen ${record.userName} (${record.dateLabel}) disetujui dan langsung diperbarui di halaman peserta.`,
        );
    };

    const handleResetAttendance = (record: AttendanceRecord) => {
        const next = reviewAttendanceRecord({
            id: record.id,
            decision: 'pending',
            reviewerName,
            note: '',
        });
        setAttendanceList(next);
        setToastMessage(
            `Status absen ${record.userName} (${record.dateLabel}) dikembalikan ke Menunggu ACC.`,
        );
    };

    const handleOpenReject = (id: string, existingNote: string) => {
        setActiveRejectId(id);
        setRejectNote(existingNote);
        setRejectError('');
    };

    const handleCancelReject = () => {
        setActiveRejectId(null);
        setRejectNote('');
        setRejectError('');
    };

    const handleSubmitRejectAttendance = (
        event: FormEvent<HTMLFormElement>,
        record: AttendanceRecord,
    ) => {
        event.preventDefault();
        const trimmed = rejectNote.trim();
        if (!trimmed) {
            setRejectError(
                'Tuliskan alasan penolakan agar peserta dapat memperbaikinya.',
            );
            return;
        }
        const next = reviewAttendanceRecord({
            id: record.id,
            decision: 'rejected',
            reviewerName,
            note: trimmed,
        });
        setAttendanceList(next);
        handleCancelReject();
        setToastMessage(
            `Absen ${record.userName} (${record.dateLabel}) ditolak beserta catatan untuk peserta.`,
        );
    };

    const handleApproveLeave = (record: LeaveRecord) => {
        const next = reviewLeaveRecord({
            id: record.id,
            decision: 'approved',
            reviewerName,
            note: 'Pengajuan disetujui Admin.',
        });
        setLeaveList(next);
        if (activeRejectId === record.id) {
            handleCancelReject();
        }
        setToastMessage(
            `Pengajuan ${record.type} ${record.userName} (${record.range}) disetujui dan tampil di halaman peserta.`,
        );
    };

    const handleResetLeave = (record: LeaveRecord) => {
        const next = reviewLeaveRecord({
            id: record.id,
            decision: 'pending',
            reviewerName,
            note: '',
        });
        setLeaveList(next);
        setToastMessage(
            `Pengajuan ${record.type} ${record.userName} dikembalikan ke Menunggu ACC.`,
        );
    };

    const handleSubmitRejectLeave = (
        event: FormEvent<HTMLFormElement>,
        record: LeaveRecord,
    ) => {
        event.preventDefault();
        const trimmed = rejectNote.trim();
        if (!trimmed) {
            setRejectError(
                'Tuliskan alasan penolakan agar peserta mengetahui alasannya.',
            );
            return;
        }
        const next = reviewLeaveRecord({
            id: record.id,
            decision: 'rejected',
            reviewerName,
            note: trimmed,
        });
        setLeaveList(next);
        handleCancelReject();
        setToastMessage(
            `Pengajuan ${record.type} ${record.userName} ditolak beserta catatan untuk peserta.`,
        );
    };

    const filterButtons: { key: FilterStatusKey; label: string }[] = [
        { key: 'all', label: `Semua (${activeStats.total})` },
        { key: 'pending', label: `Menunggu ACC (${activeStats.pending})` },
        { key: 'approved', label: `Disetujui (${activeStats.approved})` },
        { key: 'rejected', label: `Ditolak (${activeStats.rejected})` },
    ];

    return (
        <div className="space-y-5">
            <section className="rounded-xl border border-[var(--color-rule)] bg-white p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-bold text-[var(--color-ink)]">
                                Verifikasi &amp; ACC Absensi Peserta
                            </h2>
                            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Terhubung Halaman Peserta
                            </span>
                        </div>
                        <p className="text-xs text-[var(--color-muted)]">
                            Setiap presensi harian, logbook, dan pengajuan izin
                            dari peserta langsung masuk ke sini. Keputusan ACC
                            atau tolak otomatis diperbarui di dashboard peserta.
                        </p>
                    </div>

                    <div
                        role="tablist"
                        aria-label="Jenis persetujuan absensi"
                        className="inline-flex shrink-0 items-center rounded-lg border border-[var(--color-rule)] bg-slate-100 p-0.5 text-xs"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'absen'}
                            onClick={() => {
                                setActiveTab('absen');
                                handleCancelReject();
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors ${
                                activeTab === 'absen'
                                    ? 'bg-white text-[var(--color-accent)]'
                                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                            }`}
                        >
                            <span>Absen Harian</span>
                            {attendancePending > 0 && (
                                <span className="measured rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    {attendancePending}
                                </span>
                            )}
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTab === 'izin'}
                            onClick={() => {
                                setActiveTab('izin');
                                handleCancelReject();
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors ${
                                activeTab === 'izin'
                                    ? 'bg-white text-[var(--color-accent)]'
                                    : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]'
                            }`}
                        >
                            <span>Izin &amp; Sakit</span>
                            {leavePending > 0 && (
                                <span className="measured rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    {leavePending}
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            </section>

            {toastMessage && (
                <div
                    role="status"
                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
                >
                    <span>{toastMessage}</span>
                    <button
                        type="button"
                        onClick={() => setToastMessage(null)}
                        className="shrink-0 rounded px-2 py-0.5 font-semibold text-emerald-900 underline hover:bg-emerald-100"
                    >
                        Tutup
                    </button>
                </div>
            )}

            <section
                aria-label="Ringkasan status verifikasi"
                className="grid grid-cols-1 gap-4 sm:grid-cols-3"
            >
                <button
                    type="button"
                    onClick={() =>
                        setStatusFilter((prev) =>
                            prev === 'pending' ? 'all' : 'pending',
                        )
                    }
                    className={`card-interactive space-y-1.5 rounded-xl border bg-white p-4 text-left ${
                        statusFilter === 'pending'
                            ? 'border-amber-400 bg-amber-50/40'
                            : 'border-[var(--color-rule)]'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--color-muted)]">
                            Menunggu ACC
                        </span>
                        <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Perlu Tinjau
                        </span>
                    </div>
                    <div className="measured text-2xl font-bold text-amber-700">
                        {activeStats.pending}
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() =>
                        setStatusFilter((prev) =>
                            prev === 'approved' ? 'all' : 'approved',
                        )
                    }
                    className={`card-interactive space-y-1.5 rounded-xl border bg-white p-4 text-left ${
                        statusFilter === 'approved'
                            ? 'border-emerald-400 bg-emerald-50/40'
                            : 'border-[var(--color-rule)]'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--color-muted)]">
                            Disetujui Admin
                        </span>
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            ACC
                        </span>
                    </div>
                    <div className="measured text-2xl font-bold text-emerald-700">
                        {activeStats.approved}
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() =>
                        setStatusFilter((prev) =>
                            prev === 'rejected' ? 'all' : 'rejected',
                        )
                    }
                    className={`card-interactive space-y-1.5 rounded-xl border bg-white p-4 text-left ${
                        statusFilter === 'rejected'
                            ? 'border-red-400 bg-red-50/40'
                            : 'border-[var(--color-rule)]'
                    }`}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--color-muted)]">
                            Ditolak Admin
                        </span>
                        <span className="rounded border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                            Perlu Revisi
                        </span>
                    </div>
                    <div className="measured text-2xl font-bold text-red-700">
                        {activeStats.rejected}
                    </div>
                </button>
            </section>

            <section className="space-y-3 rounded-xl border border-[var(--color-rule)] bg-white p-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-6">
                        <label htmlFor="acc-search-input" className="sr-only">
                            Cari peserta magang
                        </label>
                        <input
                            id="acc-search-input"
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari nama peserta, username, atau instansi..."
                            className="console-input"
                        />
                    </div>
                    <div className="md:col-span-4">
                        <label htmlFor="acc-date-filter" className="sr-only">
                            Filter tanggal
                        </label>
                        <input
                            id="acc-date-filter"
                            type="date"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            className="console-input"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <button
                            type="button"
                            disabled={!hasActiveFilters}
                            onClick={handleResetFilters}
                            className="console-btn w-full"
                        >
                            Reset Filter
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {filterButtons.map((btn) => {
                        const isSelected = statusFilter === btn.key;
                        return (
                            <button
                                key={btn.key}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setStatusFilter(btn.key)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isSelected
                                        ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                                        : 'border-[var(--color-rule)] bg-white text-[var(--color-muted)] hover:bg-slate-50 hover:text-[var(--color-ink)]'
                                }`}
                            >
                                {btn.label}
                            </button>
                        );
                    })}
                </div>
            </section>

            {activeTab === 'absen' && (
                <section className="overflow-hidden rounded-xl border border-[var(--color-rule)] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] px-5 py-4">
                        <h3 className="text-sm font-bold text-[var(--color-ink)]">
                            Daftar Presensi &amp; Logbook Peserta
                        </h3>
                        <span className="measured text-xs font-medium text-[var(--color-muted)]">
                            Menampilkan {filteredAttendance.length} dari{' '}
                            {attendanceList.length} data
                        </span>
                    </div>

                    {filteredAttendance.length === 0 ? (
                        <div className="space-y-3 px-5 py-10 text-center">
                            <p className="text-sm font-semibold text-[var(--color-ink)]">
                                {hasActiveFilters
                                    ? 'Tidak ada data presensi yang cocok dengan filter.'
                                    : 'Belum ada data presensi peserta.'}
                            </p>
                            <p className="mx-auto max-w-md text-xs text-[var(--color-muted)]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci, tanggal, atau status filter untuk melihat data lainnya.'
                                    : 'Saat peserta melakukan Absen Masuk atau mengisi Logbook di halaman Peserta, datanya langsung muncul di daftar ini.'}
                            </p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="console-btn console-btn--sm"
                                >
                                    Reset Filter
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-[var(--color-rule)]">
                            {filteredAttendance.map((record) => {
                                const latestLogbook =
                                    record.logbooks[0] ?? null;
                                const isRejectOpen =
                                    activeRejectId === record.id;

                                return (
                                    <article
                                        key={record.id}
                                        className="space-y-3 p-5 transition-colors hover:bg-slate-50/50"
                                    >
                                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                                            <div className="min-w-0 flex-1 space-y-2.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-bold text-[var(--color-ink)]">
                                                        {record.userName}
                                                    </span>
                                                    <span className="text-xs font-medium text-[var(--color-muted)]">
                                                        @{record.userKey}
                                                    </span>
                                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                                        {record.userInstansi}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getAttendanceStatusBadgeClass(record.status)}`}
                                                    >
                                                        {record.status}
                                                    </span>
                                                    <span
                                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getApprovalBadgeClass(record.approvalStatus)}`}
                                                    >
                                                        {getApprovalLabel(
                                                            record.approvalStatus,
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
                                                    <span className="font-semibold text-[var(--color-ink)]">
                                                        {record.dateLabel}
                                                    </span>
                                                    <span className="tabular-nums">
                                                        Masuk:{' '}
                                                        <strong className="font-semibold text-[var(--color-ink)]">
                                                            {record.checkIn}
                                                        </strong>
                                                    </span>
                                                    <span className="tabular-nums">
                                                        Pulang:{' '}
                                                        <strong className="font-semibold text-[var(--color-ink)]">
                                                            {record.checkOut}
                                                        </strong>
                                                    </span>
                                                    <span>
                                                        Logbook:{' '}
                                                        <strong className="font-semibold text-[var(--color-ink)]">
                                                            {
                                                                record.logbookStatus
                                                            }
                                                        </strong>
                                                    </span>
                                                </div>

                                                {latestLogbook ? (
                                                    <div className="rounded-lg border border-[var(--color-rule)] bg-slate-50/70 px-3.5 py-2.5">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className="text-xs font-semibold text-[var(--color-ink)]">
                                                                Logbook:{' '}
                                                                {
                                                                    latestLogbook.title
                                                                }
                                                            </span>
                                                            {record.logbooks
                                                                .length > 1 && (
                                                                <span className="text-[11px] font-medium text-[var(--color-accent)]">
                                                                    +
                                                                    {record
                                                                        .logbooks
                                                                        .length -
                                                                        1}{' '}
                                                                    entri
                                                                    lainnya
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-1 text-xs text-slate-600">
                                                            {latestLogbook.desc}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <p className="text-xs text-[var(--color-muted)]">
                                                        Peserta belum mengisi
                                                        jurnal logbook hari ini.
                                                    </p>
                                                )}

                                                {record.reviewedBy && (
                                                    <div className="text-xs text-[var(--color-muted)]">
                                                        <span>
                                                            Diverifikasi oleh{' '}
                                                            <strong className="font-semibold text-[var(--color-ink)]">
                                                                {
                                                                    record.reviewedBy
                                                                }
                                                            </strong>
                                                            {record.reviewedAt
                                                                ? ` (${record.reviewedAt})`
                                                                : ''}
                                                        </span>
                                                        {record.reviewNote && (
                                                            <span className="block pt-0.5 text-slate-700">
                                                                Catatan:{' '}
                                                                {
                                                                    record.reviewNote
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                                {record.approvalStatus !==
                                                    'approved' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleApproveAttendance(
                                                                record,
                                                            )
                                                        }
                                                        aria-label={`ACC absen ${record.userName} tanggal ${record.dateLabel}`}
                                                        className="btn-press inline-flex min-h-[36px] items-center justify-center rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
                                                    >
                                                        ACC Absen
                                                    </button>
                                                )}
                                                {record.approvalStatus !==
                                                    'rejected' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleOpenReject(
                                                                record.id,
                                                                record.reviewNote,
                                                            )
                                                        }
                                                        aria-label={`Tolak absen ${record.userName} tanggal ${record.dateLabel}`}
                                                        className="btn-press inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                                    >
                                                        Tolak
                                                    </button>
                                                )}
                                                {record.approvalStatus !==
                                                    'pending' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleResetAttendance(
                                                                record,
                                                            )
                                                        }
                                                        className="console-btn console-btn--sm"
                                                    >
                                                        Batalkan
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {isRejectOpen && (
                                            <form
                                                onSubmit={(e) =>
                                                    handleSubmitRejectAttendance(
                                                        e,
                                                        record,
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Escape') {
                                                        handleCancelReject();
                                                    }
                                                }}
                                                className="space-y-2.5 rounded-lg border border-red-200 bg-red-50/60 p-3.5"
                                            >
                                                <label
                                                    htmlFor={`reject-note-${record.id}`}
                                                    className="block text-xs font-semibold text-red-900"
                                                >
                                                    Alasan Penolakan (tampil di
                                                    dashboard peserta)
                                                </label>
                                                <input
                                                    id={`reject-note-${record.id}`}
                                                    type="text"
                                                    autoFocus
                                                    value={rejectNote}
                                                    onChange={(e) => {
                                                        setRejectNote(
                                                            e.target.value,
                                                        );
                                                        if (rejectError) {
                                                            setRejectError('');
                                                        }
                                                    }}
                                                    placeholder="Contoh: Deskripsi logbook kurang jelas atau jam pulang belum sesuai."
                                                    className="console-input bg-white"
                                                />
                                                {rejectError && (
                                                    <p
                                                        role="alert"
                                                        className="text-xs font-medium text-red-700"
                                                    >
                                                        {rejectError}
                                                    </p>
                                                )}
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <button
                                                        type="submit"
                                                        className="btn-press inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700"
                                                    >
                                                        Konfirmasi Tolak
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleCancelReject
                                                        }
                                                        className="console-btn console-btn--sm"
                                                    >
                                                        Batal
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}

            {activeTab === 'izin' && (
                <section className="overflow-hidden rounded-xl border border-[var(--color-rule)] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] px-5 py-4">
                        <h3 className="text-sm font-bold text-[var(--color-ink)]">
                            Daftar Pengajuan Izin &amp; Sakit Peserta
                        </h3>
                        <span className="measured text-xs font-medium text-[var(--color-muted)]">
                            Menampilkan {filteredLeaves.length} dari{' '}
                            {leaveList.length} pengajuan
                        </span>
                    </div>

                    {filteredLeaves.length === 0 ? (
                        <div className="space-y-3 px-5 py-10 text-center">
                            <p className="text-sm font-semibold text-[var(--color-ink)]">
                                {hasActiveFilters
                                    ? 'Tidak ada pengajuan izin yang cocok dengan filter.'
                                    : 'Belum ada pengajuan izin atau sakit dari peserta.'}
                            </p>
                            <p className="mx-auto max-w-md text-xs text-[var(--color-muted)]">
                                {hasActiveFilters
                                    ? 'Ubah kata kunci, tanggal, atau status filter untuk melihat pengajuan lainnya.'
                                    : 'Pengajuan izin atau sakit yang dikirim peserta dari menu Pengajuan Izin & Sakit akan otomatis masuk ke daftar ini.'}
                            </p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="console-btn console-btn--sm"
                                >
                                    Reset Filter
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="divide-y divide-[var(--color-rule)]">
                            {filteredLeaves.map((leave) => {
                                const isRejectOpen =
                                    activeRejectId === leave.id;

                                return (
                                    <article
                                        key={leave.id}
                                        className="space-y-3 p-5 transition-colors hover:bg-slate-50/50"
                                    >
                                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                                            <div className="min-w-0 flex-1 space-y-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-bold text-[var(--color-ink)]">
                                                        {leave.userName}
                                                    </span>
                                                    <span className="text-xs font-medium text-[var(--color-muted)]">
                                                        @{leave.userKey}
                                                    </span>
                                                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                                        {leave.userInstansi}
                                                    </span>
                                                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                                                        {leave.type}
                                                    </span>
                                                    <span
                                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getApprovalBadgeClass(leave.approvalStatus)}`}
                                                    >
                                                        {getApprovalLabel(
                                                            leave.approvalStatus,
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-muted)]">
                                                    <span className="font-semibold text-[var(--color-ink)]">
                                                        Tanggal: {leave.range}
                                                    </span>
                                                    {leave.fileName && (
                                                        <span>
                                                            Lampiran:{' '}
                                                            <strong className="font-semibold text-[var(--color-ink)]">
                                                                {leave.fileName}
                                                            </strong>
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="text-xs text-slate-700">
                                                    Alasan: {leave.reason}
                                                </p>

                                                {leave.reviewedBy && (
                                                    <div className="text-xs text-[var(--color-muted)]">
                                                        <span>
                                                            Diverifikasi oleh{' '}
                                                            <strong className="font-semibold text-[var(--color-ink)]">
                                                                {
                                                                    leave.reviewedBy
                                                                }
                                                            </strong>
                                                            {leave.reviewedAt
                                                                ? ` (${leave.reviewedAt})`
                                                                : ''}
                                                        </span>
                                                        {leave.reviewNote && (
                                                            <span className="block pt-0.5 text-slate-700">
                                                                Catatan:{' '}
                                                                {
                                                                    leave.reviewNote
                                                                }
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                                {leave.approvalStatus !==
                                                    'approved' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleApproveLeave(
                                                                leave,
                                                            )
                                                        }
                                                        aria-label={`ACC ${leave.type} ${leave.userName} tanggal ${leave.range}`}
                                                        className="btn-press inline-flex min-h-[36px] items-center justify-center rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800"
                                                    >
                                                        ACC {leave.type}
                                                    </button>
                                                )}
                                                {leave.approvalStatus !==
                                                    'rejected' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleOpenReject(
                                                                leave.id,
                                                                leave.reviewNote,
                                                            )
                                                        }
                                                        aria-label={`Tolak ${leave.type} ${leave.userName}`}
                                                        className="btn-press inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                                    >
                                                        Tolak
                                                    </button>
                                                )}
                                                {leave.approvalStatus !==
                                                    'pending' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleResetLeave(
                                                                leave,
                                                            )
                                                        }
                                                        className="console-btn console-btn--sm"
                                                    >
                                                        Batalkan
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {isRejectOpen && (
                                            <form
                                                onSubmit={(e) =>
                                                    handleSubmitRejectLeave(
                                                        e,
                                                        leave,
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Escape') {
                                                        handleCancelReject();
                                                    }
                                                }}
                                                className="space-y-2.5 rounded-lg border border-red-200 bg-red-50/60 p-3.5"
                                            >
                                                <label
                                                    htmlFor={`reject-leave-${leave.id}`}
                                                    className="block text-xs font-semibold text-red-900"
                                                >
                                                    Alasan Penolakan (tampil di
                                                    dashboard peserta)
                                                </label>
                                                <input
                                                    id={`reject-leave-${leave.id}`}
                                                    type="text"
                                                    autoFocus
                                                    value={rejectNote}
                                                    onChange={(e) => {
                                                        setRejectNote(
                                                            e.target.value,
                                                        );
                                                        if (rejectError) {
                                                            setRejectError('');
                                                        }
                                                    }}
                                                    placeholder="Contoh: Lampiran surat keterangan dokter belum dilampirkan."
                                                    className="console-input bg-white"
                                                />
                                                {rejectError && (
                                                    <p
                                                        role="alert"
                                                        className="text-xs font-medium text-red-700"
                                                    >
                                                        {rejectError}
                                                    </p>
                                                )}
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <button
                                                        type="submit"
                                                        className="btn-press inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-lg bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700"
                                                    >
                                                        Konfirmasi Tolak
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleCancelReject
                                                        }
                                                        className="console-btn console-btn--sm"
                                                    >
                                                        Batal
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
