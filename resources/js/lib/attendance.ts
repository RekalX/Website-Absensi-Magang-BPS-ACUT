import {
    getWibTimeInfo,
    PESERTA_STORAGE_KEY,
    type SavedPesertaAccount,
} from './auth';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type AttendanceDayStatus =
    | 'Hadir Tepat'
    | 'Terlambat'
    | 'Izin'
    | 'Sakit';
export type LogbookStatus =
    | 'Disetujui'
    | 'Pending Review'
    | 'Ditolak'
    | 'Belum Diisi';

export interface AttendanceLogbookEntry {
    id: string;
    title: string;
    desc: string;
    createdAt: string;
}

export interface AttendanceRecord {
    id: string;
    userKey: string;
    userName: string;
    userInstansi: string;
    dateIso: string;
    dateLabel: string;
    checkIn: string;
    checkOut: string;
    status: AttendanceDayStatus;
    logbooks: AttendanceLogbookEntry[];
    logbookStatus: LogbookStatus;
    approvalStatus: ApprovalStatus;
    reviewedBy: string | null;
    reviewedAt: string | null;
    reviewNote: string;
    updatedAt: string;
}

export interface LeaveRecord {
    id: string;
    userKey: string;
    userName: string;
    userInstansi: string;
    type: 'Izin' | 'Sakit';
    startDate: string;
    endDate: string;
    range: string;
    reason: string;
    fileName: string | null;
    approvalStatus: ApprovalStatus;
    reviewedBy: string | null;
    reviewedAt: string | null;
    reviewNote: string;
    updatedAt: string;
}

export const ATTENDANCE_STORAGE_KEY = 'simagang_bps_acut_attendance_v1';
export const LEAVE_STORAGE_KEY = 'simagang_bps_acut_leaves_v1';
export const ATTENDANCE_SYNC_EVENT = 'simagang:attendance-sync';

const NAMA_HARI_ID = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
];

const NAMA_BULAN_SHORT_ID = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

export function normalizeUserKey(username: string): string {
    return username.trim().toLowerCase();
}

export function getWibDateIso(sourceDate: Date = new Date()): string {
    const { year, monthIndex, date } = getWibTimeInfo(sourceDate);
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(date).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
}

export function formatIsoDateToShortId(dateIso: string): string {
    const parts = dateIso.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
        return dateIso;
    }
    const [year, month, day] = parts;
    const bulan = NAMA_BULAN_SHORT_ID[month - 1] ?? String(month);
    return `${String(day).padStart(2, '0')} ${bulan} ${year}`;
}

export function formatIsoDateToFullId(dateIso: string): string {
    const parts = dateIso.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
        return dateIso;
    }
    const [year, month, day] = parts;
    const utcDate = new Date(Date.UTC(year, month - 1, day));
    const hari = NAMA_HARI_ID[utcDate.getUTCDay()] ?? '';
    const bulan = NAMA_BULAN_SHORT_ID[month - 1] ?? String(month);
    return `${hari}, ${day} ${bulan} ${year}`;
}

export function formatWibTimestamp(sourceDate: Date = new Date()): string {
    const dateIso = getWibDateIso(sourceDate);
    const { jamMenitWib } = getWibTimeInfo(sourceDate);
    return `${formatIsoDateToShortId(dateIso)}, ${jamMenitWib}`;
}

export function isLateCheckInWib(sourceDate: Date = new Date()): boolean {
    const { hour, minute } = getWibTimeInfo(sourceDate);
    return hour > 8 || (hour === 8 && minute > 15);
}

export function getApprovalLabel(status: ApprovalStatus): string {
    if (status === 'approved') {
        return 'Disetujui Admin';
    }
    if (status === 'rejected') {
        return 'Ditolak Admin';
    }
    return 'Menunggu ACC';
}

export function resolveUserInstansi(
    username: string,
    fallbackName?: string,
): string {
    const key = normalizeUserKey(username);
    if (typeof window !== 'undefined') {
        try {
            const raw = window.localStorage.getItem(PESERTA_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as SavedPesertaAccount[];
                if (Array.isArray(parsed)) {
                    const matched = parsed.find(
                        (item) =>
                            item.usernameAkun?.trim().toLowerCase() === key ||
                            (fallbackName &&
                                item.namaPeserta?.trim().toLowerCase() ===
                                    fallbackName.trim().toLowerCase()),
                    );
                    if (matched?.instansi) {
                        return matched.instansi;
                    }
                }
            }
        } catch {
            return resolveFallbackInstansi(key);
        }
    }

    return resolveFallbackInstansi(key);
}

function resolveFallbackInstansi(key: string): string {
    if (key === 'rekal.magang' || key === 'asreykhal.faishin') {
        return 'Universitas Malikussaleh (UNIMAL)';
    }
    if (key === 'muharrir.rajuddin') {
        return 'Politeknik Negeri Lhokseumawe (PNL)';
    }
    if (key === 'khaila.putri') {
        return 'SMA 1 Arun';
    }
    return 'Peserta Magang BPS Aceh Utara';
}

function getRecentWorkingDateIsos(
    count: number,
    referenceDate: Date = new Date(),
): string[] {
    const { year, monthIndex, date } = getWibTimeInfo(referenceDate);
    const cursor = new Date(Date.UTC(year, monthIndex, date));
    const result: string[] = [];

    while (result.length < count) {
        cursor.setUTCDate(cursor.getUTCDate() - 1);
        const dow = cursor.getUTCDay();
        if (dow === 0 || dow === 6) {
            continue;
        }
        const yyyy = cursor.getUTCFullYear();
        const mm = String(cursor.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(cursor.getUTCDate()).padStart(2, '0');
        result.push(`${yyyy}-${mm}-${dd}`);
    }

    return result;
}

export function getInitialAttendanceRecords(
    referenceDate: Date = new Date(),
): AttendanceRecord[] {
    const [day1, day2, day3] = getRecentWorkingDateIsos(3, referenceDate);

    return [
        {
            id: `att-rekal.magang-${day1}`,
            userKey: 'rekal.magang',
            userName: 'Asreykhal Faishin',
            userInstansi: 'Universitas Malikussaleh (UNIMAL)',
            dateIso: day1,
            dateLabel: formatIsoDateToFullId(day1),
            checkIn: '07:52 WIB',
            checkOut: '16:04 WIB',
            status: 'Hadir Tepat',
            logbooks: [
                {
                    id: `lb-rekal-${day1}`,
                    title: 'Validasi Data Survei Bulanan',
                    desc: 'Membantu tim IPDS memeriksa konsistensi isian kuesioner survei kecamatan.',
                    createdAt: `${formatIsoDateToShortId(day1)}, 16:04 WIB`,
                },
            ],
            logbookStatus: 'Pending Review',
            approvalStatus: 'pending',
            reviewedBy: null,
            reviewedAt: null,
            reviewNote: '',
            updatedAt: `${formatIsoDateToShortId(day1)}, 16:04 WIB`,
        },
        {
            id: `att-muharrir.rajuddin-${day1}`,
            userKey: 'muharrir.rajuddin',
            userName: 'Muharrir Rajuddin',
            userInstansi: 'Politeknik Negeri Lhokseumawe (PNL)',
            dateIso: day1,
            dateLabel: formatIsoDateToFullId(day1),
            checkIn: '08:18 WIB',
            checkOut: '16:08 WIB',
            status: 'Terlambat',
            logbooks: [
                {
                    id: `lb-muharrir-${day1}`,
                    title: 'Pemetaan Direktori Arsip Digital',
                    desc: 'Mengelompokkan dokumen surat masuk dan balasan magang per instansi.',
                    createdAt: `${formatIsoDateToShortId(day1)}, 16:08 WIB`,
                },
            ],
            logbookStatus: 'Pending Review',
            approvalStatus: 'pending',
            reviewedBy: null,
            reviewedAt: null,
            reviewNote: '',
            updatedAt: `${formatIsoDateToShortId(day1)}, 16:08 WIB`,
        },
        {
            id: `att-rekal.magang-${day2}`,
            userKey: 'rekal.magang',
            userName: 'Asreykhal Faishin',
            userInstansi: 'Universitas Malikussaleh (UNIMAL)',
            dateIso: day2,
            dateLabel: formatIsoDateToFullId(day2),
            checkIn: '07:48 WIB',
            checkOut: '16:05 WIB',
            status: 'Hadir Tepat',
            logbooks: [
                {
                    id: `lb-rekal-${day2}`,
                    title: 'Pengolahan Data Survei',
                    desc: 'Membantu tim IPDS melakukan entri dan validasi data survei bulanan.',
                    createdAt: `${formatIsoDateToShortId(day2)}, 16:05 WIB`,
                },
            ],
            logbookStatus: 'Disetujui',
            approvalStatus: 'approved',
            reviewedBy: 'Gestyan Ramadhan, S.Tr.Stat.',
            reviewedAt: `${formatIsoDateToShortId(day2)}, 16:20 WIB`,
            reviewNote: 'Presensi dan logbook lengkap.',
            updatedAt: `${formatIsoDateToShortId(day2)}, 16:20 WIB`,
        },
        {
            id: `att-rekal.magang-${day3}`,
            userKey: 'rekal.magang',
            userName: 'Asreykhal Faishin',
            userInstansi: 'Universitas Malikussaleh (UNIMAL)',
            dateIso: day3,
            dateLabel: formatIsoDateToFullId(day3),
            checkIn: '07:55 WIB',
            checkOut: '16:02 WIB',
            status: 'Hadir Tepat',
            logbooks: [
                {
                    id: `lb-rekal-${day3}`,
                    title: 'Rekapitulasi Dokumen',
                    desc: 'Menyusun arsip surat masuk dan keluar bagian tata usaha.',
                    createdAt: `${formatIsoDateToShortId(day3)}, 16:02 WIB`,
                },
            ],
            logbookStatus: 'Disetujui',
            approvalStatus: 'approved',
            reviewedBy: 'Gestyan Ramadhan, S.Tr.Stat.',
            reviewedAt: `${formatIsoDateToShortId(day3)}, 16:15 WIB`,
            reviewNote: '',
            updatedAt: `${formatIsoDateToShortId(day3)}, 16:15 WIB`,
        },
        {
            id: `att-khaila.putri-${day2}`,
            userKey: 'khaila.putri',
            userName: 'Khaila Putri',
            userInstansi: 'SMA 1 Arun',
            dateIso: day2,
            dateLabel: formatIsoDateToFullId(day2),
            checkIn: '07:45 WIB',
            checkOut: '16:00 WIB',
            status: 'Hadir Tepat',
            logbooks: [
                {
                    id: `lb-khaila-${day2}`,
                    title: 'Input Buku Tamu Pelayanan',
                    desc: 'Mencatat kunjungan layanan data statistik terpadu pada buku registrasi.',
                    createdAt: `${formatIsoDateToShortId(day2)}, 16:00 WIB`,
                },
            ],
            logbookStatus: 'Disetujui',
            approvalStatus: 'approved',
            reviewedBy: 'Gestyan Ramadhan, S.Tr.Stat.',
            reviewedAt: `${formatIsoDateToShortId(day2)}, 16:18 WIB`,
            reviewNote: '',
            updatedAt: `${formatIsoDateToShortId(day2)}, 16:18 WIB`,
        },
    ];
}

export function getInitialLeaveRecords(
    referenceDate: Date = new Date(),
): LeaveRecord[] {
    const [, , , day4, day5] = getRecentWorkingDateIsos(5, referenceDate);

    return [
        {
            id: `leave-rekal.magang-${day4}`,
            userKey: 'rekal.magang',
            userName: 'Asreykhal Faishin',
            userInstansi: 'Universitas Malikussaleh (UNIMAL)',
            type: 'Izin',
            startDate: day4,
            endDate: day4,
            range: formatIsoDateToShortId(day4),
            reason: 'Keperluan bimbingan akademik di kampus',
            fileName: 'surat-izin-kampus.pdf',
            approvalStatus: 'approved',
            reviewedBy: 'Gestyan Ramadhan, S.Tr.Stat.',
            reviewedAt: `${formatIsoDateToShortId(day4)}, 09:10 WIB`,
            reviewNote: 'Izin disetujui, lampiran lengkap.',
            updatedAt: `${formatIsoDateToShortId(day4)}, 09:10 WIB`,
        },
        {
            id: `leave-khaila.putri-${day5}`,
            userKey: 'khaila.putri',
            userName: 'Khaila Putri',
            userInstansi: 'SMA 1 Arun',
            type: 'Sakit',
            startDate: day5,
            endDate: day5,
            range: formatIsoDateToShortId(day5),
            reason: 'Demam ringan dan beristirahat sesuai saran klinik',
            fileName: 'surat-dokter-khaila.jpg',
            approvalStatus: 'pending',
            reviewedBy: null,
            reviewedAt: null,
            reviewNote: '',
            updatedAt: `${formatIsoDateToShortId(day5)}, 08:25 WIB`,
        },
    ];
}

function notifyAttendanceSync(): void {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(ATTENDANCE_SYNC_EVENT));
    }
}

export function loadAttendanceRecords(): AttendanceRecord[] {
    if (typeof window === 'undefined') {
        return getInitialAttendanceRecords();
    }
    try {
        const raw = window.localStorage.getItem(ATTENDANCE_STORAGE_KEY);
        if (!raw) {
            const initial = getInitialAttendanceRecords();
            window.localStorage.setItem(
                ATTENDANCE_STORAGE_KEY,
                JSON.stringify(initial),
            );
            return initial;
        }
        const parsed = JSON.parse(raw) as AttendanceRecord[];
        if (Array.isArray(parsed)) {
            return parsed;
        }
    } catch {
        return getInitialAttendanceRecords();
    }
    return getInitialAttendanceRecords();
}

export function saveAttendanceRecords(records: AttendanceRecord[]): void {
    if (typeof window === 'undefined') {
        return;
    }
    window.localStorage.setItem(
        ATTENDANCE_STORAGE_KEY,
        JSON.stringify(records),
    );
    notifyAttendanceSync();
}

export function loadLeaveRecords(): LeaveRecord[] {
    if (typeof window === 'undefined') {
        return getInitialLeaveRecords();
    }
    try {
        const raw = window.localStorage.getItem(LEAVE_STORAGE_KEY);
        if (!raw) {
            const initial = getInitialLeaveRecords();
            window.localStorage.setItem(
                LEAVE_STORAGE_KEY,
                JSON.stringify(initial),
            );
            return initial;
        }
        const parsed = JSON.parse(raw) as LeaveRecord[];
        if (Array.isArray(parsed)) {
            return parsed;
        }
    } catch {
        return getInitialLeaveRecords();
    }
    return getInitialLeaveRecords();
}

export function saveLeaveRecords(records: LeaveRecord[]): void {
    if (typeof window === 'undefined') {
        return;
    }
    window.localStorage.setItem(LEAVE_STORAGE_KEY, JSON.stringify(records));
    notifyAttendanceSync();
}

export function subscribeAttendanceSync(onChange: () => void): () => void {
    if (typeof window === 'undefined') {
        return () => {};
    }

    const handleStorage = (event: StorageEvent) => {
        if (
            event.key === null ||
            event.key === ATTENDANCE_STORAGE_KEY ||
            event.key === LEAVE_STORAGE_KEY
        ) {
            onChange();
        }
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener(ATTENDANCE_SYNC_EVENT, onChange);

    return () => {
        window.removeEventListener('storage', handleStorage);
        window.removeEventListener(ATTENDANCE_SYNC_EVENT, onChange);
    };
}

export interface RecordCheckInInput {
    userKey: string;
    userName: string;
    userInstansi: string;
    now?: Date;
}

export function applyUserCheckIn(
    records: AttendanceRecord[],
    input: RecordCheckInInput,
): AttendanceRecord[] {
    const now = input.now ?? new Date();
    const userKey = normalizeUserKey(input.userKey);
    const todayIso = getWibDateIso(now);
    const { jamMenitWib } = getWibTimeInfo(now);
    const timestamp = formatWibTimestamp(now);
    const dayStatus: AttendanceDayStatus = isLateCheckInWib(now)
        ? 'Terlambat'
        : 'Hadir Tepat';

    const existing = records.find(
        (row) => row.userKey === userKey && row.dateIso === todayIso,
    );

    if (existing) {
        if (existing.approvalStatus !== 'rejected') {
            return records;
        }
        return records.map((row) =>
            row.id === existing.id
                ? {
                      ...row,
                      userName: input.userName,
                      userInstansi: input.userInstansi,
                      checkIn: jamMenitWib,
                      status: dayStatus,
                      approvalStatus: 'pending',
                      reviewedBy: null,
                      reviewedAt: null,
                      reviewNote: '',
                      updatedAt: timestamp,
                  }
                : row,
        );
    }

    const created: AttendanceRecord = {
        id: `att-${userKey}-${todayIso}-${now.getTime()}`,
        userKey,
        userName: input.userName,
        userInstansi: input.userInstansi,
        dateIso: todayIso,
        dateLabel: formatIsoDateToFullId(todayIso),
        checkIn: jamMenitWib,
        checkOut: '-',
        status: dayStatus,
        logbooks: [],
        logbookStatus: 'Belum Diisi',
        approvalStatus: 'pending',
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: '',
        updatedAt: timestamp,
    };

    return [created, ...records];
}

export function recordUserCheckIn(
    input: RecordCheckInInput,
): AttendanceRecord[] {
    const current = loadAttendanceRecords();
    const next = applyUserCheckIn(current, input);
    if (next !== current) {
        saveAttendanceRecords(next);
    }
    return next;
}

export interface RecordLogbookInput {
    userKey: string;
    userName: string;
    userInstansi: string;
    title: string;
    desc: string;
    now?: Date;
}

export function applyUserLogbookAndCheckOut(
    records: AttendanceRecord[],
    input: RecordLogbookInput,
): AttendanceRecord[] {
    const title = input.title.trim();
    const desc = input.desc.trim();
    if (!title || !desc) {
        return records;
    }

    const now = input.now ?? new Date();
    const userKey = normalizeUserKey(input.userKey);
    const todayIso = getWibDateIso(now);
    const { jamMenitWib } = getWibTimeInfo(now);
    const timestamp = formatWibTimestamp(now);
    const logbookEntry: AttendanceLogbookEntry = {
        id: `lb-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        desc,
        createdAt: timestamp,
    };

    const existing = records.find(
        (row) => row.userKey === userKey && row.dateIso === todayIso,
    );

    if (existing) {
        return records.map((row) =>
            row.id === existing.id
                ? {
                      ...row,
                      userName: input.userName,
                      userInstansi: input.userInstansi,
                      checkOut:
                          row.checkOut === '-' ? jamMenitWib : row.checkOut,
                      logbooks: [logbookEntry, ...row.logbooks],
                      logbookStatus: 'Pending Review',
                      approvalStatus: 'pending',
                      reviewedBy: null,
                      reviewedAt: null,
                      reviewNote: '',
                      updatedAt: timestamp,
                  }
                : row,
        );
    }

    const dayStatus: AttendanceDayStatus = isLateCheckInWib(now)
        ? 'Terlambat'
        : 'Hadir Tepat';
    const created: AttendanceRecord = {
        id: `att-${userKey}-${todayIso}-${now.getTime()}`,
        userKey,
        userName: input.userName,
        userInstansi: input.userInstansi,
        dateIso: todayIso,
        dateLabel: formatIsoDateToFullId(todayIso),
        checkIn: jamMenitWib,
        checkOut: jamMenitWib,
        status: dayStatus,
        logbooks: [logbookEntry],
        logbookStatus: 'Pending Review',
        approvalStatus: 'pending',
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: '',
        updatedAt: timestamp,
    };

    return [created, ...records];
}

export function recordUserLogbookAndCheckOut(
    input: RecordLogbookInput,
): AttendanceRecord[] {
    const current = loadAttendanceRecords();
    const next = applyUserLogbookAndCheckOut(current, input);
    if (next !== current) {
        saveAttendanceRecords(next);
    }
    return next;
}

export interface ReviewDecisionInput {
    id: string;
    decision: ApprovalStatus;
    reviewerName: string;
    note?: string;
    now?: Date;
}

export function applyAttendanceReview(
    records: AttendanceRecord[],
    input: ReviewDecisionInput,
): AttendanceRecord[] {
    const now = input.now ?? new Date();
    const timestamp = formatWibTimestamp(now);
    const trimmedNote = (input.note ?? '').trim();

    return records.map((row) => {
        if (row.id !== input.id) {
            return row;
        }
        const hasLogbook = row.logbooks.length > 0;
        const nextLogbookStatus: LogbookStatus = !hasLogbook
            ? 'Belum Diisi'
            : input.decision === 'approved'
              ? 'Disetujui'
              : input.decision === 'rejected'
                ? 'Ditolak'
                : 'Pending Review';

        return {
            ...row,
            approvalStatus: input.decision,
            logbookStatus: nextLogbookStatus,
            reviewedBy:
                input.decision === 'pending' ? null : input.reviewerName,
            reviewedAt: input.decision === 'pending' ? null : timestamp,
            reviewNote: input.decision === 'pending' ? '' : trimmedNote,
            updatedAt: timestamp,
        };
    });
}

export function reviewAttendanceRecord(
    input: ReviewDecisionInput,
): AttendanceRecord[] {
    const current = loadAttendanceRecords();
    const next = applyAttendanceReview(current, input);
    saveAttendanceRecords(next);
    return next;
}

export interface SubmitLeaveInput {
    userKey: string;
    userName: string;
    userInstansi: string;
    type: 'Izin' | 'Sakit';
    startDate: string;
    endDate?: string;
    reason: string;
    fileName?: string | null;
    now?: Date;
}

export function applyUserLeaveSubmission(
    records: LeaveRecord[],
    input: SubmitLeaveInput,
): LeaveRecord[] {
    const reason = input.reason.trim();
    if (!input.startDate || !reason) {
        return records;
    }

    const now = input.now ?? new Date();
    const userKey = normalizeUserKey(input.userKey);
    const endDate =
        input.endDate && input.endDate >= input.startDate
            ? input.endDate
            : input.startDate;
    const range =
        endDate !== input.startDate
            ? `${formatIsoDateToShortId(input.startDate)} s/d ${formatIsoDateToShortId(endDate)}`
            : formatIsoDateToShortId(input.startDate);

    const created: LeaveRecord = {
        id: `leave-${userKey}-${now.getTime()}`,
        userKey,
        userName: input.userName,
        userInstansi: input.userInstansi,
        type: input.type,
        startDate: input.startDate,
        endDate,
        range,
        reason,
        fileName: input.fileName ?? null,
        approvalStatus: 'pending',
        reviewedBy: null,
        reviewedAt: null,
        reviewNote: '',
        updatedAt: formatWibTimestamp(now),
    };

    return [created, ...records];
}

export function submitUserLeave(input: SubmitLeaveInput): LeaveRecord[] {
    const current = loadLeaveRecords();
    const next = applyUserLeaveSubmission(current, input);
    if (next !== current) {
        saveLeaveRecords(next);
    }
    return next;
}

export function applyLeaveReview(
    records: LeaveRecord[],
    input: ReviewDecisionInput,
): LeaveRecord[] {
    const now = input.now ?? new Date();
    const timestamp = formatWibTimestamp(now);
    const trimmedNote = (input.note ?? '').trim();

    return records.map((row) =>
        row.id === input.id
            ? {
                  ...row,
                  approvalStatus: input.decision,
                  reviewedBy:
                      input.decision === 'pending' ? null : input.reviewerName,
                  reviewedAt: input.decision === 'pending' ? null : timestamp,
                  reviewNote: input.decision === 'pending' ? '' : trimmedNote,
                  updatedAt: timestamp,
              }
            : row,
    );
}

export function reviewLeaveRecord(input: ReviewDecisionInput): LeaveRecord[] {
    const current = loadLeaveRecords();
    const next = applyLeaveReview(current, input);
    saveLeaveRecords(next);
    return next;
}

export function isDateInLeaveRange(
    dateIso: string,
    leave: LeaveRecord,
): boolean {
    return dateIso >= leave.startDate && dateIso <= leave.endDate;
}

export function countPendingApprovals(
    attendance: AttendanceRecord[],
    leaves: LeaveRecord[],
): {
    attendancePending: number;
    leavePending: number;
    totalPending: number;
} {
    const attendancePending = attendance.filter(
        (item) => item.approvalStatus === 'pending',
    ).length;
    const leavePending = leaves.filter(
        (item) => item.approvalStatus === 'pending',
    ).length;
    return {
        attendancePending,
        leavePending,
        totalPending: attendancePending + leavePending,
    };
}
