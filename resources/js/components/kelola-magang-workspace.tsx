import {
    type FormEvent,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from 'react';
import NavIcon from '@/components/nav-icon';

export type KelolaMagangSubMenu =
    | 'surat-masuk'
    | 'surat-keluar'
    | 'peserta-magang';
export type JenisArsipSurat = 'masuk' | 'keluar';
export type JenjangInstansi = 'Perguruan Tinggi' | 'SMK';

export interface ArsipSuratRecord {
    id: string;
    jenis: JenisArsipSurat;
    nomorSurat: string;
    tanggalSurat: string;
    tanggalProses: string;
    instansi: string;
    narahubung: string;
    nomorHp: string;
    softCopyUrl: string;
}

export interface PesertaMagangRecord {
    id: string;
    nomorSuratMasuk: string;
    namaPeserta: string;
    usernameAkun: string;
    passwordAkun: string;
    nimNisn: string;
    jenjang: JenjangInstansi;
    instansi: string;
    fakultas: string;
    jurusanProdi: string;
    nomorHpPeserta: string;
    tanggalMulai: string;
    tanggalSelesai: string;
}

interface KampusAcehConfig {
    nama: string;
    aliases: string[];
    fakultas: Record<string, string[]>;
}

export const KAMPUS_ACEH_LIST: KampusAcehConfig[] = [
    {
        nama: 'Universitas Malikussaleh (UNIMAL)',
        aliases: ['unimal', 'malikussaleh'],
        fakultas: {
            'Fakultas Teknik': [
                'Teknik Informatika',
                'Sistem Informasi',
                'Teknik Industri',
                'Teknik Sipil',
                'Teknik Elektro',
                'Teknik Kimia',
            ],
            'Fakultas Ekonomi dan Bisnis': [
                'Ekonomi Pembangunan',
                'Manajemen',
                'Akuntansi',
                'Ekonomi Syariah',
            ],
            'Fakultas Ilmu Sosial dan Ilmu Politik': [
                'Administrasi Publik',
                'Ilmu Komunikasi',
                'Ilmu Politik',
                'Sosiologi',
            ],
            'Fakultas Pertanian': ['Agribisnis', 'Agroteknologi', 'Akuakultur'],
        },
    },
    {
        nama: 'Politeknik Negeri Lhokseumawe (PNL)',
        aliases: ['pnl', 'politeknik negeri lhokseumawe'],
        fakultas: {
            'Jurusan Teknologi Informasi dan Komputer': [
                'Teknik Informatika',
                'Teknologi Rekayasa Komputer Jaringan',
                'Teknologi Rekayasa Multimedia',
            ],
            'Jurusan Tata Niaga': [
                'Akuntansi',
                'Administrasi Bisnis',
                'Akuntansi Lembaga Keuangan Syariah',
            ],
            'Jurusan Teknik Elektro': [
                'Teknologi Listrik',
                'Teknologi Telekomunikasi',
                'Teknologi Rekayasa Instrumentasi dan Kontrol',
            ],
        },
    },
    {
        nama: 'IAIN Lhokseumawe',
        aliases: ['iain lhokseumawe', 'uin suna', 'iain'],
        fakultas: {
            'Fakultas Ekonomi dan Bisnis Islam': [
                'Ekonomi Syariah',
                'Perbankan Syariah',
                'Akuntansi Syariah',
            ],
            'Fakultas Tarbiyah dan Ilmu Keguruan': [
                'Tadris Matematika',
                'Manajemen Pendidikan Islam',
                'Pendidikan Agama Islam',
            ],
            'Fakultas Ushuluddin Adab dan Dakwah': [
                'Komunikasi dan Penyiaran Islam',
                'Bimbingan dan Konseling Islam',
            ],
        },
    },
    {
        nama: 'UIN Ar-Raniry',
        aliases: ['uin ar-raniry', 'ar-raniry'],
        fakultas: {
            'Fakultas Sains dan Teknologi': [
                'Teknologi Informasi',
                'Teknik Lingkungan',
                'Biologi',
            ],
            'Fakultas Ekonomi dan Bisnis Islam': [
                'Ekonomi Syariah',
                'Perbankan Syariah',
                'Ilmu Ekonomi',
            ],
            'Fakultas Ilmu Sosial dan Ilmu Pemerintahan': [
                'Ilmu Administrasi Negara',
                'Ilmu Politik',
            ],
        },
    },
    {
        nama: 'Universitas Bumi Persada',
        aliases: ['bumi persada', 'unbp'],
        fakultas: {
            'Fakultas Ekonomi dan Bisnis': [
                'Manajemen',
                'Akuntansi',
                'Bisnis Digital',
            ],
            'Fakultas Sains dan Teknologi': ['Informatika', 'Sistem Informasi'],
        },
    },
    {
        nama: 'Universitas Islam Kebangsaan Indonesia (UNIKI)',
        aliases: ['uniki', 'islam kebangsaan'],
        fakultas: {
            'Fakultas Komputer dan Multimedia': [
                'Informatika',
                'Sistem Informasi',
            ],
            'Fakultas Ekonomi dan Bisnis': ['Manajemen', 'Akuntansi'],
        },
    },
];

interface SmkAcehUtaraConfig {
    nama: string;
    aliases: string[];
    jurusan: string[];
}

export const SMK_ACEH_UTARA_LIST: SmkAcehUtaraConfig[] = [
    {
        nama: 'SMKN 1 Lhoksukon',
        aliases: ['smkn 1 lhoksukon', 'smk negeri 1 lhoksukon'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Rekayasa Perangkat Lunak (RPL)',
            'Akuntansi dan Keuangan Lembaga (AKL)',
            'Manajemen Perkantoran dan Layanan Bisnis (MPLB)',
            'Desain Komunikasi Visual (DKV)',
        ],
    },
    {
        nama: 'SMKN 1 Dewantara',
        aliases: ['smkn 1 dewantara', 'smk negeri 1 dewantara'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Rekayasa Perangkat Lunak (RPL)',
            'Desain Komunikasi Visual (DKV)',
            'Teknik Elektronika Industri (TEI)',
        ],
    },
    {
        nama: 'SMKN 1 Muara Batu',
        aliases: ['smkn 1 muara batu', 'smk negeri 1 muara batu'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Akuntansi dan Keuangan Lembaga (AKL)',
            'Manajemen Perkantoran dan Layanan Bisnis (MPLB)',
            'Desain Komunikasi Visual (DKV)',
        ],
    },
    {
        nama: 'SMKN 1 Syamtalira Aron',
        aliases: ['smkn 1 syamtalira aron', 'smk negeri 1 syamtalira aron'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Rekayasa Perangkat Lunak (RPL)',
            'Akuntansi dan Keuangan Lembaga (AKL)',
            'Manajemen Perkantoran dan Layanan Bisnis (MPLB)',
        ],
    },
    {
        nama: 'SMKN 1 Tanah Jambo Aye',
        aliases: ['smkn 1 tanah jambo aye', 'smk negeri 1 tanah jambo aye'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Akuntansi dan Keuangan Lembaga (AKL)',
            'Manajemen Perkantoran dan Layanan Bisnis (MPLB)',
            'Desain Komunikasi Visual (DKV)',
        ],
    },
    {
        nama: 'SMKN 1 Baktiya',
        aliases: ['smkn 1 baktiya', 'smk negeri 1 baktiya'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Rekayasa Perangkat Lunak (RPL)',
            'Akuntansi dan Keuangan Lembaga (AKL)',
        ],
    },
    {
        nama: 'SMKN 1 Nisam',
        aliases: ['smkn 1 nisam', 'smk negeri 1 nisam'],
        jurusan: [
            'Teknik Komputer dan Jaringan (TKJ)',
            'Manajemen Perkantoran dan Layanan Bisnis (MPLB)',
            'Desain Komunikasi Visual (DKV)',
        ],
    },
    {
        nama: 'SMA 1 Arun',
        aliases: ['sma 1 arun', 'sman 1 arun', 'sma arun'],
        jurusan: ['IPA / MIPA', 'IPS / Soshum', 'Informatika'],
    },
];

export const REFERENSI_NOMOR_SURAT: {
    nomor: string;
    instansi: string;
    jenis: JenisArsipSurat;
}[] = [
    {
        nomor: 'B-412/UN45.1.1/PK.01.06/2026',
        instansi: 'Universitas Malikussaleh (UNIMAL)',
        jenis: 'masuk',
    },
    {
        nomor: '089/PL20.R1/PK.01.02/2026',
        instansi: 'Politeknik Negeri Lhokseumawe (PNL)',
        jenis: 'masuk',
    },
    {
        nomor: '421.3/118/SMA1-ARUN/2026',
        instansi: 'SMA 1 Arun',
        jenis: 'masuk',
    },
    {
        nomor: '421.5/114/SMKN1-LSK/2026',
        instansi: 'SMKN 1 Lhoksukon',
        jenis: 'masuk',
    },
];

function getTodayIsoDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getInitialArsipSurat(): ArsipSuratRecord[] {
    const today = getTodayIsoDate();
    const currentMonthPrefix = today.slice(0, 7);
    return [
        {
            id: 'arsip-1',
            jenis: 'masuk',
            nomorSurat: 'B-412/UN45.1.1/PK.01.06/2026',
            tanggalSurat: `${currentMonthPrefix}-03`,
            tanggalProses: `${currentMonthPrefix}-04`,
            instansi: 'Universitas Malikussaleh (UNIMAL)',
            narahubung: 'Asreykhal Faishin',
            nomorHp: '081234567890',
            softCopyUrl:
                'https://drive.google.com/file/d/1bps-acut-unimal-412/view',
        },
        {
            id: 'arsip-2',
            jenis: 'masuk',
            nomorSurat: '089/PL20.R1/PK.01.02/2026',
            tanggalSurat: `${currentMonthPrefix}-06`,
            tanggalProses: `${currentMonthPrefix}-07`,
            instansi: 'Politeknik Negeri Lhokseumawe (PNL)',
            narahubung: 'Muharrir Rajuddin',
            nomorHp: '081234567890',
            softCopyUrl:
                'https://drive.google.com/file/d/1bps-acut-pnl-089/view',
        },
        {
            id: 'arsip-3',
            jenis: 'masuk',
            nomorSurat: '421.3/118/SMA1-ARUN/2026',
            tanggalSurat: `${currentMonthPrefix}-09`,
            tanggalProses: `${currentMonthPrefix}-10`,
            instansi: 'SMA 1 Arun',
            narahubung: 'Khaila Putri',
            nomorHp: '081234567890',
            softCopyUrl:
                'https://drive.google.com/file/d/1bps-acut-sma1-arun-118/view',
        },
        {
            id: 'arsip-4',
            jenis: 'masuk',
            nomorSurat: '421.5/114/SMKN1-LSK/2026',
            tanggalSurat: `${currentMonthPrefix}-11`,
            tanggalProses: `${currentMonthPrefix}-12`,
            instansi: 'SMKN 1 Lhoksukon',
            narahubung: 'Muhammad Teuku',
            nomorHp: '081234567890',
            softCopyUrl: '',
        },
    ];
}

function buildDefaultUsernameFromName(fullName: string): string {
    return fullName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .join('.');
}

function getInitialPesertaMagang(): PesertaMagangRecord[] {
    const today = getTodayIsoDate();
    const currentMonthPrefix = today.slice(0, 7);
    return [
        {
            id: 'peserta-1',
            nomorSuratMasuk: 'B-412/UN45.1.1/PK.01.06/2026',
            namaPeserta: 'Asreykhal Faishin',
            usernameAkun: 'asreykhal.faishin',
            passwordAkun: 'MagangBPS#2026',
            nimNisn: '220170142',
            jenjang: 'Perguruan Tinggi',
            instansi: 'Universitas Malikussaleh (UNIMAL)',
            fakultas: 'Fakultas Teknik',
            jurusanProdi: 'Teknik Informatika',
            nomorHpPeserta: '081234567890',
            tanggalMulai: `${currentMonthPrefix}-05`,
            tanggalSelesai: `${currentMonthPrefix}-30`,
        },
        {
            id: 'peserta-2',
            nomorSuratMasuk: '089/PL20.R1/PK.01.02/2026',
            namaPeserta: 'Muharrir Rajuddin',
            usernameAkun: 'muharrir.rajuddin',
            passwordAkun: 'MagangBPS#2026',
            nimNisn: '2205730019',
            jenjang: 'Perguruan Tinggi',
            instansi: 'Politeknik Negeri Lhokseumawe (PNL)',
            fakultas: 'Jurusan Teknologi Informasi dan Komputer',
            jurusanProdi: 'Teknik Informatika',
            nomorHpPeserta: '081234567890',
            tanggalMulai: `${currentMonthPrefix}-08`,
            tanggalSelesai: `${currentMonthPrefix}-30`,
        },
        {
            id: 'peserta-3',
            nomorSuratMasuk: '421.3/118/SMA1-ARUN/2026',
            namaPeserta: 'Khaila Putri',
            usernameAkun: 'khaila.putri',
            passwordAkun: 'MagangBPS#2026',
            nimNisn: '0081924402',
            jenjang: 'SMK',
            instansi: 'SMA 1 Arun',
            fakultas: '',
            jurusanProdi: 'IPA / MIPA',
            nomorHpPeserta: '081234567890',
            tanggalMulai: `${currentMonthPrefix}-10`,
            tanggalSelesai: `${currentMonthPrefix}-30`,
        },
        {
            id: 'peserta-4',
            nomorSuratMasuk: '421.5/114/SMKN1-LSK/2026',
            namaPeserta: 'Muhammad Teuku',
            usernameAkun: 'muhammad.teuku',
            passwordAkun: 'MagangBPS#2026',
            nimNisn: '0078123941',
            jenjang: 'SMK',
            instansi: 'SMKN 1 Lhoksukon',
            fakultas: '',
            jurusanProdi: 'Rekayasa Perangkat Lunak (RPL)',
            nomorHpPeserta: '081234567890',
            tanggalMulai: `${currentMonthPrefix}-12`,
            tanggalSelesai: `${currentMonthPrefix}-30`,
        },
    ];
}

const ARSIP_STORAGE_KEY = 'simagang_bps_acut_arsip_v3';
const PESERTA_STORAGE_KEY = 'simagang_bps_acut_peserta_v4';

export function loadSavedArsipSurat(): ArsipSuratRecord[] {
    if (typeof window === 'undefined') {
        return getInitialArsipSurat();
    }
    try {
        const raw = window.localStorage.getItem(ARSIP_STORAGE_KEY);
        if (!raw) {
            return getInitialArsipSurat();
        }
        const parsed = JSON.parse(raw) as ArsipSuratRecord[];
        return Array.isArray(parsed) && parsed.length > 0
            ? parsed
            : getInitialArsipSurat();
    } catch {
        return getInitialArsipSurat();
    }
}

function normalizePesertaKey(value: string): string {
    return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function dedupePesertaMagang(
    records: PesertaMagangRecord[],
): PesertaMagangRecord[] {
    const seenUsernames = new Set<string>();
    const seenSuratNama = new Set<string>();
    const uniqueRecords: PesertaMagangRecord[] = [];

    for (const item of records) {
        const usernameKey = normalizePesertaKey(item.usernameAkun ?? '');
        const suratKey = normalizePesertaKey(item.nomorSuratMasuk ?? '');
        const namaKey = normalizePesertaKey(item.namaPeserta ?? '');
        const suratNamaKey =
            suratKey && namaKey ? `${suratKey}::${namaKey}` : '';

        if (
            (usernameKey && seenUsernames.has(usernameKey)) ||
            (suratNamaKey && seenSuratNama.has(suratNamaKey))
        ) {
            continue;
        }

        if (usernameKey) {
            seenUsernames.add(usernameKey);
        }
        if (suratNamaKey) {
            seenSuratNama.add(suratNamaKey);
        }
        uniqueRecords.push(item);
    }

    return uniqueRecords;
}

export function loadSavedPesertaMagang(): PesertaMagangRecord[] {
    if (typeof window === 'undefined') {
        return getInitialPesertaMagang();
    }
    try {
        const raw = window.localStorage.getItem(PESERTA_STORAGE_KEY);
        if (!raw) {
            return getInitialPesertaMagang();
        }
        const parsed = JSON.parse(raw) as PesertaMagangRecord[];
        if (!Array.isArray(parsed) || parsed.length === 0) {
            return getInitialPesertaMagang();
        }
        const deduped = dedupePesertaMagang(parsed);
        if (deduped.length !== parsed.length) {
            try {
                window.localStorage.setItem(
                    PESERTA_STORAGE_KEY,
                    JSON.stringify(deduped),
                );
            } catch {
                return deduped;
            }
        }
        return deduped;
    } catch {
        return getInitialPesertaMagang();
    }
}

export function detectInstansiProfile(rawInstansi: string): {
    jenjang: JenjangInstansi;
    matchedName: string;
    defaultFakultas: string;
    defaultProdi: string;
} {
    const normalized = rawInstansi.trim().toLowerCase();

    for (const smk of SMK_ACEH_UTARA_LIST) {
        if (
            smk.nama.toLowerCase() === normalized ||
            smk.aliases.some((alias) => normalized.includes(alias))
        ) {
            return {
                jenjang: 'SMK',
                matchedName: smk.nama,
                defaultFakultas: '',
                defaultProdi: smk.jurusan[0] ?? '',
            };
        }
    }

    if (
        normalized.includes('smk') ||
        normalized.includes('sekolah menengah kejuruan')
    ) {
        const fallbackSmk = SMK_ACEH_UTARA_LIST[0];
        return {
            jenjang: 'SMK',
            matchedName: rawInstansi.trim() || fallbackSmk.nama,
            defaultFakultas: '',
            defaultProdi: fallbackSmk.jurusan[0] ?? '',
        };
    }

    for (const kampus of KAMPUS_ACEH_LIST) {
        if (
            kampus.nama.toLowerCase() === normalized ||
            kampus.aliases.some((alias) => normalized.includes(alias))
        ) {
            const fakultasKeys = Object.keys(kampus.fakultas);
            const firstFakultas = fakultasKeys[0] ?? '';
            const firstProdi = firstFakultas
                ? (kampus.fakultas[firstFakultas]?.[0] ?? '')
                : '';
            return {
                jenjang: 'Perguruan Tinggi',
                matchedName: kampus.nama,
                defaultFakultas: firstFakultas,
                defaultProdi: firstProdi,
            };
        }
    }

    const defaultKampus = KAMPUS_ACEH_LIST[0];
    const firstFakultas = Object.keys(defaultKampus.fakultas)[0] ?? '';
    return {
        jenjang: 'Perguruan Tinggi',
        matchedName: rawInstansi.trim() || defaultKampus.nama,
        defaultFakultas: firstFakultas,
        defaultProdi: defaultKampus.fakultas[firstFakultas]?.[0] ?? '',
    };
}

function formatTanggalIndo(isoDate: string): string {
    if (!isoDate) {
        return '-';
    }
    const parts = isoDate.split('-');
    if (parts.length !== 3) {
        return isoDate;
    }
    const [year, month, day] = parts;
    const bulanNames = [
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
    const monthIndex = Number(month) - 1;
    const monthLabel = bulanNames[monthIndex] ?? month;
    return `${day} ${monthLabel} ${year}`;
}

export interface KelolaMagangWorkspaceProps {
    activeMenu: KelolaMagangSubMenu;
    onNavigateMenu: (menu: KelolaMagangSubMenu) => void;
    roleLabel: 'Superadmin' | 'Admin';
}

export default function KelolaMagangWorkspace({
    activeMenu,
    onNavigateMenu,
    roleLabel,
}: KelolaMagangWorkspaceProps) {
    const [arsipList, setArsipList] = useState<ArsipSuratRecord[]>(() =>
        loadSavedArsipSurat(),
    );
    const [pesertaList, setPesertaList] = useState<PesertaMagangRecord[]>(() =>
        loadSavedPesertaMagang(),
    );

    useEffect(() => {
        try {
            window.localStorage.setItem(
                ARSIP_STORAGE_KEY,
                JSON.stringify(arsipList),
            );
        } catch {
            return;
        }
    }, [arsipList]);

    useEffect(() => {
        try {
            window.localStorage.setItem(
                PESERTA_STORAGE_KEY,
                JSON.stringify(pesertaList),
            );
        } catch {
            return;
        }
    }, [pesertaList]);

    const [tabFilter, setTabFilter] = useState<'masuk' | 'keluar' | 'semua'>(
        () => (activeMenu === 'surat-keluar' ? 'keluar' : 'masuk'),
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [onlyMissingSoftCopy, setOnlyMissingSoftCopy] = useState(false);
    const [addDropdownOpen, setAddDropdownOpen] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [statusToast, setStatusToast] = useState<string | null>(null);

    useEffect(() => {
        if (activeMenu === 'surat-masuk') {
            setTabFilter('masuk');
        } else if (activeMenu === 'surat-keluar') {
            setTabFilter('keluar');
        }
    }, [activeMenu]);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingArsipId, setEditingArsipId] = useState<string | null>(null);
    const [formJenis, setFormJenis] = useState<JenisArsipSurat>('masuk');
    const [formNomorSurat, setFormNomorSurat] = useState('');
    const [nomorPickerOpen, setNomorPickerOpen] = useState(false);
    const [formTanggalSurat, setFormTanggalSurat] = useState(() =>
        getTodayIsoDate(),
    );
    const [formTanggalProses, setFormTanggalProses] = useState(() =>
        getTodayIsoDate(),
    );
    const [formInstansi, setFormInstansi] = useState('');
    const [formNarahubung, setFormNarahubung] = useState('');
    const [formNomorHp, setFormNomorHp] = useState('');
    const [formSoftCopyUrl, setFormSoftCopyUrl] = useState('');
    const [formError, setFormError] = useState<string | null>(null);

    const suratMasukRecords = useMemo(
        () => arsipList.filter((item) => item.jenis === 'masuk'),
        [arsipList],
    );

    const [selectedNomorSuratMasuk, setSelectedNomorSuratMasuk] =
        useState<string>(() => suratMasukRecords[0]?.nomorSurat ?? '');
    const [pesertaJenjang, setPesertaJenjang] =
        useState<JenjangInstansi>('Perguruan Tinggi');
    const [pesertaInstansi, setPesertaInstansi] = useState<string>(
        KAMPUS_ACEH_LIST[0].nama,
    );
    const [pesertaFakultas, setPesertaFakultas] =
        useState<string>('Fakultas Teknik');
    const [pesertaJurusanProdi, setPesertaJurusanProdi] =
        useState<string>('Teknik Informatika');
    const [pesertaNama, setPesertaNama] = useState(
        () => suratMasukRecords[0]?.narahubung ?? '',
    );
    const [pesertaUsername, setPesertaUsername] = useState(() =>
        buildDefaultUsernameFromName(suratMasukRecords[0]?.narahubung ?? ''),
    );
    const [pesertaPassword, setPesertaPassword] = useState('MagangBPS#2026');
    const [showPesertaPassword, setShowPesertaPassword] = useState(false);
    const [pesertaNimNisn, setPesertaNimNisn] = useState('');
    const [pesertaNomorHp, setPesertaNomorHp] = useState(
        () => suratMasukRecords[0]?.nomorHp ?? '',
    );
    const [pesertaTanggalMulai, setPesertaTanggalMulai] = useState(() =>
        getTodayIsoDate(),
    );
    const [pesertaTanggalSelesai, setPesertaTanggalSelesai] = useState(() =>
        getTodayIsoDate(),
    );
    const [pesertaFormError, setPesertaFormError] = useState<string | null>(
        null,
    );
    const [autoDetectedNotice, setAutoDetectedNotice] = useState<string | null>(
        null,
    );

    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const instansiDatalistId = useId();
    const nomorSuratDatalistId = useId();

    const applyNomorSuratMasukToPeserta = (nomorSurat: string) => {
        setSelectedNomorSuratMasuk(nomorSurat);
        const foundRecord = suratMasukRecords.find(
            (item) => item.nomorSurat === nomorSurat,
        );
        if (!foundRecord) {
            setAutoDetectedNotice(null);
            return;
        }
        const detected = detectInstansiProfile(foundRecord.instansi);
        setPesertaJenjang(detected.jenjang);
        setPesertaInstansi(detected.matchedName);
        setPesertaFakultas(detected.defaultFakultas);
        setPesertaJurusanProdi(detected.defaultProdi);
        setPesertaNama(foundRecord.narahubung);
        setPesertaNomorHp(foundRecord.nomorHp);
        setPesertaUsername(
            buildDefaultUsernameFromName(foundRecord.narahubung),
        );
        setAutoDetectedNotice(
            `Terhubung otomatis dari surat ${foundRecord.nomorSurat}: nama peserta ${foundRecord.narahubung} (${detected.matchedName}).`,
        );
    };

    useEffect(() => {
        if (selectedNomorSuratMasuk) {
            const foundRecord = suratMasukRecords.find(
                (item) => item.nomorSurat === selectedNomorSuratMasuk,
            );
            if (foundRecord) {
                const detected = detectInstansiProfile(foundRecord.instansi);
                setPesertaJenjang(detected.jenjang);
                setPesertaInstansi(detected.matchedName);
                setPesertaFakultas(detected.defaultFakultas);
                setPesertaJurusanProdi(detected.defaultProdi);
                setPesertaNama(foundRecord.narahubung);
                setPesertaNomorHp(foundRecord.nomorHp);
                setPesertaUsername((prev) =>
                    prev.trim()
                        ? prev
                        : buildDefaultUsernameFromName(foundRecord.narahubung),
                );
                setAutoDetectedNotice(
                    `Terhubung otomatis dari surat ${foundRecord.nomorSurat}: nama peserta ${foundRecord.narahubung} (${detected.matchedName}).`,
                );
            }
        }
    }, [selectedNomorSuratMasuk, suratMasukRecords]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setAddDropdownOpen(false);
                setNomorPickerOpen(false);
                setModalOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setAddDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () =>
            document.removeEventListener('mousedown', handleOutsideClick);
    }, []);

    const currentMonthPrefix = getTodayIsoDate().slice(0, 7);
    const totalMasukBulanIni = useMemo(
        () =>
            arsipList.filter(
                (item) =>
                    item.jenis === 'masuk' &&
                    item.tanggalProses.startsWith(currentMonthPrefix),
            ).length,
        [arsipList, currentMonthPrefix],
    );

    const totalKeluarBulanIni = useMemo(
        () =>
            arsipList.filter(
                (item) =>
                    item.jenis === 'keluar' &&
                    item.tanggalProses.startsWith(currentMonthPrefix),
            ).length,
        [arsipList, currentMonthPrefix],
    );

    const totalBelumAdaSoftCopy = useMemo(
        () => arsipList.filter((item) => !item.softCopyUrl.trim()).length,
        [arsipList],
    );

    const filteredArsip = useMemo(() => {
        return arsipList.filter((item) => {
            if (tabFilter !== 'semua' && item.jenis !== tabFilter) {
                return false;
            }
            if (onlyMissingSoftCopy && item.softCopyUrl.trim() !== '') {
                return false;
            }
            if (
                dateFilter &&
                item.tanggalSurat !== dateFilter &&
                item.tanggalProses !== dateFilter
            ) {
                return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase();
                const matchesNomor = item.nomorSurat.toLowerCase().includes(q);
                const matchesInstansi = item.instansi.toLowerCase().includes(q);
                const matchesNarahubung = item.narahubung
                    .toLowerCase()
                    .includes(q);
                const matchesHp = item.nomorHp.toLowerCase().includes(q);
                if (
                    !matchesNomor &&
                    !matchesInstansi &&
                    !matchesNarahubung &&
                    !matchesHp
                ) {
                    return false;
                }
            }
            return true;
        });
    }, [arsipList, tabFilter, onlyMissingSoftCopy, dateFilter, searchQuery]);

    const labelKolomTanggalProses =
        tabFilter === 'keluar'
            ? 'Tanggal Dikirim'
            : tabFilter === 'masuk'
              ? 'Tanggal Diterima'
              : 'Tanggal Diterima / Dikirim';

    const labelKolomInstansi =
        tabFilter === 'keluar'
            ? 'Instansi Tujuan'
            : tabFilter === 'masuk'
              ? 'Pengirim (Asal Instansi)'
              : 'Pengirim / Instansi Tujuan';

    const allInstitutionOptions = useMemo(() => {
        return [
            ...KAMPUS_ACEH_LIST.map((k) => k.nama),
            ...SMK_ACEH_UTARA_LIST.map((s) => s.nama),
        ];
    }, []);

    const availableNomorReferensi = useMemo(() => {
        const seen = new Set<string>();
        return arsipList
            .filter((item) => item.jenis === formJenis)
            .map((item) => ({
                nomor: item.nomorSurat,
                instansi: item.instansi,
                jenis: item.jenis,
            }))
            .filter((entry) => {
                if (seen.has(entry.nomor)) {
                    return false;
                }
                seen.add(entry.nomor);
                return true;
            });
    }, [arsipList, formJenis]);

    const openTambahArsipModal = (jenis: JenisArsipSurat) => {
        const today = getTodayIsoDate();
        setEditingArsipId(null);
        setFormJenis(jenis);
        setFormNomorSurat('');
        setNomorPickerOpen(false);
        setFormTanggalSurat(today);
        setFormTanggalProses(today);
        setFormInstansi(KAMPUS_ACEH_LIST[0].nama);
        setFormNarahubung('');
        setFormNomorHp('');
        setFormSoftCopyUrl('');
        setFormError(null);
        setAddDropdownOpen(false);
        setModalOpen(true);
    };

    const openEditArsipModal = (record: ArsipSuratRecord) => {
        setEditingArsipId(record.id);
        setFormJenis(record.jenis);
        setFormNomorSurat(record.nomorSurat);
        setNomorPickerOpen(false);
        setFormTanggalSurat(record.tanggalSurat);
        setFormTanggalProses(record.tanggalProses);
        setFormInstansi(record.instansi);
        setFormNarahubung(record.narahubung);
        setFormNomorHp(record.nomorHp);
        setFormSoftCopyUrl(record.softCopyUrl);
        setFormError(null);
        setModalOpen(true);
    };

    const handlePickNomorReferensi = (nomor: string, instansi: string) => {
        setFormNomorSurat(nomor);
        if (instansi) {
            setFormInstansi(instansi);
        }
        setNomorPickerOpen(false);
    };

    const handleSimpanArsip = (event: FormEvent) => {
        event.preventDefault();
        if (!formNomorSurat.trim()) {
            setFormError(
                'Nomor Surat wajib diisi atau dipilih dari daftar nomor terdaftar.',
            );
            return;
        }
        if (!formInstansi.trim()) {
            setFormError('Nama instansi pengirim atau tujuan wajib diisi.');
            return;
        }
        if (!formNarahubung.trim()) {
            setFormError('Nama narahubung wajib diisi.');
            return;
        }
        if (!formNomorHp.trim()) {
            setFormError('Nomor HP narahubung wajib diisi.');
            return;
        }

        const normalizedUrl = formSoftCopyUrl.trim();
        if (editingArsipId) {
            setArsipList((prev) =>
                prev.map((item) =>
                    item.id === editingArsipId
                        ? {
                              ...item,
                              jenis: formJenis,
                              nomorSurat: formNomorSurat.trim(),
                              tanggalSurat: formTanggalSurat,
                              tanggalProses: formTanggalProses,
                              instansi: formInstansi.trim(),
                              narahubung: formNarahubung.trim(),
                              nomorHp: formNomorHp.trim(),
                              softCopyUrl: normalizedUrl,
                          }
                        : item,
                ),
            );
            setStatusToast(
                `Arsip surat ${formNomorSurat.trim()} berhasil diperbarui.`,
            );
        } else {
            const newRecord: ArsipSuratRecord = {
                id: `arsip-${Date.now()}`,
                jenis: formJenis,
                nomorSurat: formNomorSurat.trim(),
                tanggalSurat: formTanggalSurat,
                tanggalProses: formTanggalProses,
                instansi: formInstansi.trim(),
                narahubung: formNarahubung.trim(),
                nomorHp: formNomorHp.trim(),
                softCopyUrl: normalizedUrl,
            };
            setArsipList((prev) => [newRecord, ...prev]);
            if (formJenis === 'masuk') {
                setSelectedNomorSuratMasuk(newRecord.nomorSurat);
            }
            setStatusToast(
                formJenis === 'masuk'
                    ? `Surat Masuk ${newRecord.nomorSurat} tersimpan dan langsung terhubung ke dropdown Peserta Magang.`
                    : `Surat Keluar ${newRecord.nomorSurat} berhasil disimpan ke arsip.`,
            );
        }

        setModalOpen(false);
        setTabFilter(formJenis);
        onNavigateMenu(formJenis === 'masuk' ? 'surat-masuk' : 'surat-keluar');
    };

    const handleCopyPhone = async (id: string, phone: string) => {
        try {
            await navigator.clipboard.writeText(phone);
        } catch {
            return;
        }
        setCopiedId(id);
        window.setTimeout(() => {
            setCopiedId((current) => (current === id ? null : current));
        }, 1800);
    };

    const handleJumpToPesertaWithSurat = (record: ArsipSuratRecord) => {
        applyNomorSuratMasukToPeserta(record.nomorSurat);
        onNavigateMenu('peserta-magang');
    };

    const selectedKampusConfig = useMemo(() => {
        return (
            KAMPUS_ACEH_LIST.find((item) => item.nama === pesertaInstansi) ??
            KAMPUS_ACEH_LIST[0]
        );
    }, [pesertaInstansi]);

    const availableFakultasList = useMemo(() => {
        return Object.keys(selectedKampusConfig.fakultas);
    }, [selectedKampusConfig]);

    const availableProdiKampusList = useMemo(() => {
        return selectedKampusConfig.fakultas[pesertaFakultas] ?? [];
    }, [selectedKampusConfig, pesertaFakultas]);

    const selectedSmkConfig = useMemo(() => {
        return (
            SMK_ACEH_UTARA_LIST.find((item) => item.nama === pesertaInstansi) ??
            SMK_ACEH_UTARA_LIST[0]
        );
    }, [pesertaInstansi]);

    const availableJurusanSmkList = useMemo(() => {
        return selectedSmkConfig.jurusan;
    }, [selectedSmkConfig]);

    const handleSwitchJenjang = (nextJenjang: JenjangInstansi) => {
        setPesertaJenjang(nextJenjang);
        if (nextJenjang === 'Perguruan Tinggi') {
            const firstKampus = KAMPUS_ACEH_LIST[0];
            const firstFak = Object.keys(firstKampus.fakultas)[0] ?? '';
            const firstProdi = firstKampus.fakultas[firstFak]?.[0] ?? '';
            setPesertaInstansi(firstKampus.nama);
            setPesertaFakultas(firstFak);
            setPesertaJurusanProdi(firstProdi);
        } else {
            const firstSmk = SMK_ACEH_UTARA_LIST[0];
            setPesertaInstansi(firstSmk.nama);
            setPesertaFakultas('');
            setPesertaJurusanProdi(firstSmk.jurusan[0] ?? '');
        }
    };

    const handleSelectKampus = (namaKampus: string) => {
        setPesertaInstansi(namaKampus);
        const found = KAMPUS_ACEH_LIST.find((item) => item.nama === namaKampus);
        if (found) {
            const firstFak = Object.keys(found.fakultas)[0] ?? '';
            const firstProdi = found.fakultas[firstFak]?.[0] ?? '';
            setPesertaFakultas(firstFak);
            setPesertaJurusanProdi(firstProdi);
        }
    };

    const handleSelectFakultas = (namaFakultas: string) => {
        setPesertaFakultas(namaFakultas);
        const prodiList = selectedKampusConfig.fakultas[namaFakultas] ?? [];
        setPesertaJurusanProdi(prodiList[0] ?? '');
    };

    const handleSelectSmk = (namaSmk: string) => {
        setPesertaInstansi(namaSmk);
        setPesertaFakultas('');
        const found = SMK_ACEH_UTARA_LIST.find((item) => item.nama === namaSmk);
        if (found) {
            setPesertaJurusanProdi(found.jurusan[0] ?? '');
        }
    };

    const handleSimpanPeserta = (event: FormEvent) => {
        event.preventDefault();
        if (!selectedNomorSuratMasuk.trim()) {
            setPesertaFormError(
                'Pilih Nomor Surat Permohonan (Surat Masuk) terlebih dahulu.',
            );
            return;
        }
        if (!pesertaNama.trim()) {
            setPesertaFormError('Nama lengkap peserta magang wajib diisi.');
            return;
        }
        if (!pesertaUsername.trim()) {
            setPesertaFormError('Username akun user peserta wajib diisi.');
            return;
        }
        if (!pesertaPassword.trim()) {
            setPesertaFormError('Password akun user peserta wajib diisi.');
            return;
        }
        if (!pesertaNimNisn.trim()) {
            setPesertaFormError(
                'Nomor Induk Mahasiswa (NIM) atau NISN wajib diisi.',
            );
            return;
        }

        const newPeserta: PesertaMagangRecord = {
            id: `peserta-${Date.now()}`,
            nomorSuratMasuk: selectedNomorSuratMasuk,
            namaPeserta: pesertaNama.trim(),
            usernameAkun: pesertaUsername.trim(),
            passwordAkun: pesertaPassword.trim(),
            nimNisn: pesertaNimNisn.trim(),
            jenjang: pesertaJenjang,
            instansi: pesertaInstansi,
            fakultas:
                pesertaJenjang === 'Perguruan Tinggi' ? pesertaFakultas : '',
            jurusanProdi: pesertaJurusanProdi,
            nomorHpPeserta: pesertaNomorHp.trim() || '-',
            tanggalMulai: pesertaTanggalMulai,
            tanggalSelesai: pesertaTanggalSelesai,
        };

        const normalizedUsername = normalizePesertaKey(newPeserta.usernameAkun);
        const normalizedSurat = normalizePesertaKey(newPeserta.nomorSuratMasuk);
        const normalizedNama = normalizePesertaKey(newPeserta.namaPeserta);
        const isUpdatingExisting = pesertaList.some(
            (item) =>
                normalizePesertaKey(item.usernameAkun) === normalizedUsername ||
                (normalizePesertaKey(item.nomorSuratMasuk) ===
                    normalizedSurat &&
                    normalizePesertaKey(item.namaPeserta) === normalizedNama),
        );

        setPesertaList((prev) => dedupePesertaMagang([newPeserta, ...prev]));
        setPesertaNimNisn('');
        setPesertaFormError(null);
        setStatusToast(
            isUpdatingExisting
                ? `Data peserta ${newPeserta.namaPeserta} (akun: ${newPeserta.usernameAkun}) berhasil diperbarui.`
                : `Peserta ${newPeserta.namaPeserta} (akun: ${newPeserta.usernameAkun}) berhasil disimpan.`,
        );
    };

    const selectedSuratMasukDetail = useMemo(
        () =>
            suratMasukRecords.find(
                (item) => item.nomorSurat === selectedNomorSuratMasuk,
            ) ?? null,
        [suratMasukRecords, selectedNomorSuratMasuk],
    );

    return (
        <div className="space-y-5">
            {statusToast && (
                <div
                    role="status"
                    className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2 text-xs text-emerald-900"
                >
                    <span className="font-medium">{statusToast}</span>
                    <button
                        type="button"
                        onClick={() => setStatusToast(null)}
                        className="shrink-0 text-xs font-semibold text-emerald-800 underline"
                    >
                        Tutup
                    </button>
                </div>
            )}

            {(activeMenu === 'surat-masuk' ||
                activeMenu === 'surat-keluar') && (
                <div className="space-y-5">
                    <section
                        aria-label="Ringkasan Statistik Arsip Surat"
                        className="grid grid-cols-1 gap-4 md:grid-cols-3"
                    >
                        <div className="card-interactive flex flex-col justify-between gap-3 rounded-xl border border-[var(--color-rule)] bg-white p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <span className="text-xs font-medium text-[var(--color-muted)]">
                                        Total Surat Masuk Bulan Ini
                                    </span>
                                    <div className="measured text-2xl font-bold text-[var(--color-ink)]">
                                        {totalMasukBulanIni}
                                    </div>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                    <NavIcon
                                        name="surat-masuk"
                                        className="h-3.5 w-3.5"
                                    />
                                    <span>Surat Masuk</span>
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-2 text-xs text-[var(--color-muted)]">
                                <span>
                                    Terhubung ke dropdown Peserta Magang
                                </span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTabFilter('masuk');
                                        setOnlyMissingSoftCopy(false);
                                        onNavigateMenu('surat-masuk');
                                    }}
                                    className="font-semibold text-[var(--color-accent)] hover:underline"
                                >
                                    Lihat Masuk
                                </button>
                            </div>
                        </div>

                        <div className="card-interactive flex flex-col justify-between gap-3 rounded-xl border border-[var(--color-rule)] bg-white p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <span className="text-xs font-medium text-[var(--color-muted)]">
                                        Total Surat Keluar Bulan Ini
                                    </span>
                                    <div className="measured text-2xl font-bold text-[var(--color-ink)]">
                                        {totalKeluarBulanIni}
                                    </div>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                    <NavIcon
                                        name="surat-keluar"
                                        className="h-3.5 w-3.5"
                                    />
                                    <span>Surat Keluar</span>
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-2 text-xs text-[var(--color-muted)]">
                                <span>Surat balasan resmi BPS Aceh Utara</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTabFilter('keluar');
                                        setOnlyMissingSoftCopy(false);
                                        onNavigateMenu('surat-keluar');
                                    }}
                                    className="font-semibold text-[var(--color-accent)] hover:underline"
                                >
                                    Lihat Keluar
                                </button>
                            </div>
                        </div>

                        <div className="card-interactive flex flex-col justify-between gap-3 rounded-xl border border-[var(--color-rule)] bg-white p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1">
                                    <span className="text-xs font-medium text-[var(--color-muted)]">
                                        Surat Belum Ada Soft Copy
                                    </span>
                                    <div className="measured text-2xl font-bold text-amber-700">
                                        {totalBelumAdaSoftCopy}
                                    </div>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                    <span>Pengingat {roleLabel}</span>
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-2 text-xs text-[var(--color-muted)]">
                                <span>
                                    Arsip yang tautan cloud-nya masih kosong
                                </span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTabFilter('semua');
                                        setOnlyMissingSoftCopy((prev) => !prev);
                                    }}
                                    className="font-semibold text-amber-800 hover:underline"
                                >
                                    {onlyMissingSoftCopy
                                        ? 'Tampilkan Semua'
                                        : 'Filter Kosong'}
                                </button>
                            </div>
                        </div>
                    </section>

                    <section
                        aria-label="Toolbar Pencarian dan Aksi Arsip Surat"
                        className="space-y-3.5 rounded-xl border border-[var(--color-rule)] bg-white p-4"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-rule)] pb-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTabFilter('masuk');
                                        onNavigateMenu('surat-masuk');
                                    }}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                        tabFilter === 'masuk'
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'bg-slate-100 text-[var(--color-ink-2)] hover:bg-slate-200'
                                    }`}
                                >
                                    Surat Permohonan (Masuk)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTabFilter('keluar');
                                        onNavigateMenu('surat-keluar');
                                    }}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                        tabFilter === 'keluar'
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'bg-slate-100 text-[var(--color-ink-2)] hover:bg-slate-200'
                                    }`}
                                >
                                    Surat Balasan (Keluar)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setTabFilter('semua')}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                        tabFilter === 'semua'
                                            ? 'bg-[var(--color-accent)] text-white'
                                            : 'bg-slate-100 text-[var(--color-ink-2)] hover:bg-slate-200'
                                    }`}
                                >
                                    Gabungan Semua Arsip
                                </button>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-[var(--color-muted)]">
                                <span>
                                    Menampilkan{' '}
                                    <strong className="text-[var(--color-ink)]">
                                        {filteredArsip.length}
                                    </strong>{' '}
                                    arsip surat
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onNavigateMenu('peserta-magang')
                                    }
                                    className="console-btn console-btn--sm !min-h-[32px] !px-2.5"
                                >
                                    <NavIcon
                                        name="peserta-magang"
                                        className="h-3.5 w-3.5"
                                    />
                                    <span>Ke Halaman Peserta Magang</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 items-center gap-3 lg:grid-cols-12">
                            <div className="relative lg:col-span-6">
                                <label
                                    htmlFor="search-arsip-input"
                                    className="sr-only"
                                >
                                    Cari nomor surat, instansi pengirim,
                                    narahubung, atau nomor HP
                                </label>
                                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--color-muted)]">
                                    <svg
                                        className="h-4 w-4"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        aria-hidden="true"
                                    >
                                        <circle cx="11" cy="11" r="7" />
                                        <path d="m20 20-3.5-3.5" />
                                    </svg>
                                </span>
                                <input
                                    id="search-arsip-input"
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder="Cari nomor surat, pengirim kampus/SMK, narahubung, atau nomor HP..."
                                    className="console-input !min-h-[40px] !pl-9 !text-xs"
                                />
                            </div>

                            <div className="flex items-center gap-2 lg:col-span-3">
                                <label
                                    htmlFor="filter-tanggal-arsip"
                                    className="sr-only"
                                >
                                    Filter Tanggal Surat
                                </label>
                                <input
                                    id="filter-tanggal-arsip"
                                    type="date"
                                    value={dateFilter}
                                    onChange={(e) =>
                                        setDateFilter(e.target.value)
                                    }
                                    className="console-input !min-h-[40px] !text-xs"
                                />
                                {(dateFilter ||
                                    searchQuery ||
                                    onlyMissingSoftCopy) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDateFilter('');
                                            setSearchQuery('');
                                            setOnlyMissingSoftCopy(false);
                                        }}
                                        className="console-btn console-btn--sm !min-h-[40px] shrink-0"
                                    >
                                        Reset
                                    </button>
                                )}
                            </div>

                            <div
                                ref={dropdownRef}
                                className="relative flex items-center justify-end gap-2 lg:col-span-3"
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        openTambahArsipModal(
                                            tabFilter === 'keluar'
                                                ? 'keluar'
                                                : 'masuk',
                                        )
                                    }
                                    className="console-btn console-btn--primary !min-h-[40px] !px-3.5 !text-xs"
                                >
                                    <span>
                                        {tabFilter === 'keluar'
                                            ? '+ Input Surat Keluar'
                                            : '+ Input Surat Masuk'}
                                    </span>
                                </button>

                                <div className="relative">
                                    <button
                                        type="button"
                                        aria-expanded={addDropdownOpen}
                                        aria-haspopup="menu"
                                        onClick={() =>
                                            setAddDropdownOpen((prev) => !prev)
                                        }
                                        className="console-btn !min-h-[40px] !px-3 !text-xs font-semibold"
                                    >
                                        <span>+ Tambah Arsip</span>
                                        <NavIcon
                                            name="chevron-down"
                                            className={`h-3.5 w-3.5 transition-transform ${
                                                addDropdownOpen
                                                    ? 'rotate-180'
                                                    : ''
                                            }`}
                                        />
                                    </button>

                                    {addDropdownOpen && (
                                        <div
                                            role="menu"
                                            className="absolute right-0 z-30 mt-1.5 w-56 space-y-1 rounded-xl border border-[var(--color-rule-2)] bg-white p-1.5 shadow-sm"
                                        >
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() =>
                                                    openTambahArsipModal(
                                                        'masuk',
                                                    )
                                                }
                                                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-slate-50"
                                            >
                                                <span>Tambah Surat Masuk</span>
                                                <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                                    Masuk
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() =>
                                                    openTambahArsipModal(
                                                        'keluar',
                                                    )
                                                }
                                                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--color-ink)] hover:bg-slate-50"
                                            >
                                                <span>Tambah Surat Keluar</span>
                                                <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                                                    Keluar
                                                </span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    <section
                        aria-label="Tabel DataGrid Arsip Surat"
                        className="overflow-hidden rounded-xl border border-[var(--color-rule)] bg-white"
                    >
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                    <tr className="border-b border-[var(--color-rule)] bg-slate-50/80 text-xs font-semibold text-[var(--color-ink-2)]">
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            Jenis
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            Nomor Surat
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            Tanggal Surat
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            {labelKolomTanggalProses}
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            {labelKolomInstansi}
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            Narahubung
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            Nomor HP & Aksi Kontak
                                        </th>
                                        <th className="px-3.5 py-3 whitespace-nowrap">
                                            Link Soft Copy Surat
                                        </th>
                                        <th className="px-3.5 py-3 text-right whitespace-nowrap">
                                            Tautan Peserta
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--color-rule)] text-xs">
                                    {filteredArsip.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={9}
                                                className="px-4 py-10 text-center text-[var(--color-muted)]"
                                            >
                                                Tidak ada arsip surat yang cocok
                                                dengan filter pencarian saat
                                                ini.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredArsip.map((item) => {
                                            const isMasuk =
                                                item.jenis === 'masuk';
                                            const linkedCount =
                                                pesertaList.filter(
                                                    (p) =>
                                                        p.nomorSuratMasuk ===
                                                        item.nomorSurat,
                                                ).length;

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="transition-colors hover:bg-slate-50/70"
                                                >
                                                    <td className="px-3.5 py-3 whitespace-nowrap">
                                                        {isMasuk ? (
                                                            <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                                                                Masuk
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                                                                Keluar
                                                            </span>
                                                        )}
                                                    </td>

                                                    <td className="px-3.5 py-3 whitespace-nowrap">
                                                        <div className="measured font-semibold text-[var(--color-ink)]">
                                                            {item.nomorSurat}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditArsipModal(
                                                                    item,
                                                                )
                                                            }
                                                            className="text-[11px] text-[var(--color-accent)] hover:underline"
                                                        >
                                                            Ubah detail surat
                                                        </button>
                                                    </td>

                                                    <td className="measured px-3.5 py-3 whitespace-nowrap text-[var(--color-ink-2)]">
                                                        {formatTanggalIndo(
                                                            item.tanggalSurat,
                                                        )}
                                                    </td>

                                                    <td className="measured px-3.5 py-3 whitespace-nowrap text-[var(--color-ink-2)]">
                                                        {formatTanggalIndo(
                                                            item.tanggalProses,
                                                        )}
                                                    </td>

                                                    <td className="px-3.5 py-3">
                                                        <div className="font-semibold text-[var(--color-ink)]">
                                                            {item.instansi}
                                                        </div>
                                                        <div className="text-[11px] text-[var(--color-muted)]">
                                                            {
                                                                detectInstansiProfile(
                                                                    item.instansi,
                                                                ).jenjang
                                                            }
                                                        </div>
                                                    </td>

                                                    <td className="px-3.5 py-3 font-medium whitespace-nowrap text-[var(--color-ink)]">
                                                        {item.narahubung}
                                                    </td>

                                                    <td className="px-3.5 py-3 whitespace-nowrap">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="measured font-medium text-[var(--color-ink)]">
                                                                {item.nomorHp}
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleCopyPhone(
                                                                        item.id,
                                                                        item.nomorHp,
                                                                    )
                                                                }
                                                                title="Salin Nomor HP"
                                                                className="rounded border border-[var(--color-rule-2)] bg-white px-2 py-1 text-[11px] font-medium text-[var(--color-ink-2)] hover:bg-slate-100"
                                                            >
                                                                {copiedId ===
                                                                item.id
                                                                    ? 'Tersalin'
                                                                    : 'Salin'}
                                                            </button>
                                                        </div>
                                                    </td>

                                                    <td className="px-3.5 py-3 whitespace-nowrap">
                                                        {item.softCopyUrl.trim() ? (
                                                            <a
                                                                href={
                                                                    item.softCopyUrl
                                                                }
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-rule-2)] bg-slate-50 px-2.5 py-1 font-semibold text-[var(--color-accent)] hover:bg-slate-100"
                                                            >
                                                                <span>
                                                                    Buka Dokumen
                                                                </span>
                                                                <svg
                                                                    className="h-3.5 w-3.5 shrink-0"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2"
                                                                    aria-hidden="true"
                                                                >
                                                                    <path d="M7 17 17 7" />
                                                                    <path d="M7 7h10v10" />
                                                                </svg>
                                                            </a>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openEditArsipModal(
                                                                        item,
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800 hover:bg-amber-100"
                                                            >
                                                                <span>
                                                                    Lengkapi
                                                                    Soft Copy
                                                                </span>
                                                            </button>
                                                        )}
                                                    </td>

                                                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                                                        {isMasuk ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleJumpToPesertaWithSurat(
                                                                        item,
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--color-accent-soft)] px-2.5 py-1 font-semibold text-[var(--color-accent)] hover:bg-blue-100"
                                                            >
                                                                <span>
                                                                    Peserta (
                                                                    {
                                                                        linkedCount
                                                                    }
                                                                    )
                                                                </span>
                                                            </button>
                                                        ) : (
                                                            <span className="text-[var(--color-muted)]">
                                                                Arsip Balasan
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            )}

            {activeMenu === 'peserta-magang' && (
                <form
                    onSubmit={handleSimpanPeserta}
                    className="flex flex-col gap-3 rounded-xl border border-[var(--color-rule)] bg-white p-4 sm:p-5"
                >
                    <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-2.5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm font-bold text-[var(--color-ink)]">
                                        Formulir Peserta Magang
                                    </h2>
                                    <span className="rounded bg-[var(--color-accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent)]">
                                        Terhubung Surat Masuk
                                    </span>
                                </div>
                                <p className="text-[11px] text-[var(--color-muted)]">
                                    Pilih Nomor Surat Permohonan untuk
                                    mendeteksi otomatis kategori kampus atau SMK
                                    beserta nama instansinya.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => onNavigateMenu('surat-masuk')}
                                className="console-btn console-btn--sm shrink-0 !px-2.5 !py-1.5 !text-xs"
                            >
                                <NavIcon
                                    name="surat-masuk"
                                    className="h-3.5 w-3.5"
                                />
                                <span>
                                    Surat Masuk ({suratMasukRecords.length})
                                </span>
                            </button>
                        </div>

                        {pesertaFormError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800"
                            >
                                {pesertaFormError}
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                            <div className="space-y-1 sm:col-span-7">
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor="select-surat-permohonan"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Surat Permohonan (Nomor Surat Masuk
                                        Terdaftar)
                                    </label>
                                </div>
                                <select
                                    id="select-surat-permohonan"
                                    value={selectedNomorSuratMasuk}
                                    onChange={(e) =>
                                        applyNomorSuratMasukToPeserta(
                                            e.target.value,
                                        )
                                    }
                                    className="console-input !min-h-[36px] !py-1.5 !text-xs font-medium"
                                >
                                    {suratMasukRecords.map((surat) => (
                                        <option
                                            key={surat.id}
                                            value={surat.nomorSurat}
                                        >
                                            {surat.nomorSurat} ({surat.instansi}
                                            )
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1 sm:col-span-5">
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor="input-nama-otomatis-surat"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Nama dari Nomor Surat (Otomatis)
                                    </label>
                                    <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                        Terisi Otomatis
                                    </span>
                                </div>
                                <input
                                    id="input-nama-otomatis-surat"
                                    type="text"
                                    readOnly
                                    value={
                                        selectedSuratMasukDetail?.narahubung ??
                                        pesertaNama
                                    }
                                    className="console-input !min-h-[36px] border-emerald-200 bg-emerald-50/40 !py-1.5 !text-xs font-semibold text-[var(--color-ink)]"
                                />
                            </div>
                        </div>
                        {autoDetectedNotice && (
                            <div className="truncate rounded-md border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] text-blue-900">
                                {autoDetectedNotice}
                            </div>
                        )}

                        <div className="space-y-1">
                            <span className="block text-xs font-semibold text-[var(--color-ink)]">
                                Kategori Jenjang Pendidikan
                            </span>
                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleSwitchJenjang('Perguruan Tinggi')
                                    }
                                    className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                                        pesertaJenjang === 'Perguruan Tinggi'
                                            ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-ink)]'
                                            : 'border-[var(--color-rule)] bg-slate-50/60 text-[var(--color-ink-2)] hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="text-xs font-bold">
                                        Perguruan Tinggi
                                    </div>
                                    <div className="truncate text-[11px] text-[var(--color-muted)]">
                                        Universitas, Politeknik, atau Institut
                                        di Aceh
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSwitchJenjang('SMK')}
                                    className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                                        pesertaJenjang === 'SMK'
                                            ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-ink)]'
                                            : 'border-[var(--color-rule)] bg-slate-50/60 text-[var(--color-ink-2)] hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="text-xs font-bold">
                                        Sekolah Menengah Kejuruan (SMK)
                                    </div>
                                    <div className="truncate text-[11px] text-[var(--color-muted)]">
                                        SMK di Kabupaten Aceh Utara (Tanpa
                                        Fakultas)
                                    </div>
                                </button>
                            </div>
                        </div>

                        {pesertaJenjang === 'Perguruan Tinggi' ? (
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="select-kampus-aceh"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Perguruan Tinggi di Aceh
                                    </label>
                                    <select
                                        id="select-kampus-aceh"
                                        value={pesertaInstansi}
                                        onChange={(e) =>
                                            handleSelectKampus(e.target.value)
                                        }
                                        className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                    >
                                        {KAMPUS_ACEH_LIST.map((kampus) => (
                                            <option
                                                key={kampus.nama}
                                                value={kampus.nama}
                                            >
                                                {kampus.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label
                                        htmlFor="select-fakultas-kampus"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Fakultas / Jurusan Utama
                                    </label>
                                    <select
                                        id="select-fakultas-kampus"
                                        value={pesertaFakultas}
                                        onChange={(e) =>
                                            handleSelectFakultas(e.target.value)
                                        }
                                        className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                    >
                                        {availableFakultasList.map((fak) => (
                                            <option key={fak} value={fak}>
                                                {fak}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label
                                        htmlFor="select-prodi-kampus"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Program Studi
                                    </label>
                                    <select
                                        id="select-prodi-kampus"
                                        value={pesertaJurusanProdi}
                                        onChange={(e) =>
                                            setPesertaJurusanProdi(
                                                e.target.value,
                                            )
                                        }
                                        className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                    >
                                        {availableProdiKampusList.map(
                                            (prodi) => (
                                                <option
                                                    key={prodi}
                                                    value={prodi}
                                                >
                                                    {prodi}
                                                </option>
                                            ),
                                        )}
                                    </select>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <label
                                        htmlFor="select-smk-acut"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Sekolah (SMK) di Kabupaten Aceh Utara
                                    </label>
                                    <select
                                        id="select-smk-acut"
                                        value={pesertaInstansi}
                                        onChange={(e) =>
                                            handleSelectSmk(e.target.value)
                                        }
                                        className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                    >
                                        {SMK_ACEH_UTARA_LIST.map((smk) => (
                                            <option
                                                key={smk.nama}
                                                value={smk.nama}
                                            >
                                                {smk.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label
                                        htmlFor="select-jurusan-smk"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Kompetensi Keahlian / Jurusan SMK
                                    </label>
                                    <select
                                        id="select-jurusan-smk"
                                        value={pesertaJurusanProdi}
                                        onChange={(e) =>
                                            setPesertaJurusanProdi(
                                                e.target.value,
                                            )
                                        }
                                        className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                    >
                                        {availableJurusanSmkList.map((jur) => (
                                            <option key={jur} value={jur}>
                                                {jur}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                            <div className="space-y-1">
                                <label
                                    htmlFor="input-nama-peserta"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Nama Lengkap Peserta
                                </label>
                                <input
                                    id="input-nama-peserta"
                                    type="text"
                                    value={pesertaNama}
                                    onChange={(e) => {
                                        const nextName = e.target.value;
                                        setPesertaNama(nextName);
                                        setPesertaUsername(
                                            buildDefaultUsernameFromName(
                                                nextName,
                                            ),
                                        );
                                    }}
                                    placeholder="Contoh: Asreykhal Faishin"
                                    className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                />
                            </div>

                            <div className="space-y-1">
                                <label
                                    htmlFor="input-nim-nisn"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    {pesertaJenjang === 'Perguruan Tinggi'
                                        ? 'NIM Mahasiswa'
                                        : 'NISN Siswa'}
                                </label>
                                <input
                                    id="input-nim-nisn"
                                    type="text"
                                    value={pesertaNimNisn}
                                    onChange={(e) =>
                                        setPesertaNimNisn(e.target.value)
                                    }
                                    placeholder={
                                        pesertaJenjang === 'Perguruan Tinggi'
                                            ? 'Contoh: 200180157'
                                            : 'Contoh: 0076512098'
                                    }
                                    className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                />
                            </div>

                            <div className="space-y-1">
                                <label
                                    htmlFor="input-hp-peserta"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Nomor HP Peserta
                                </label>
                                <input
                                    id="input-hp-peserta"
                                    type="tel"
                                    value={pesertaNomorHp}
                                    onChange={(e) =>
                                        setPesertaNomorHp(e.target.value)
                                    }
                                    placeholder="0812xxxxxxxx"
                                    className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 rounded-lg border border-[var(--color-rule)] bg-slate-50/70 p-2.5 sm:grid-cols-2">
                            <div className="space-y-1">
                                <label
                                    htmlFor="input-username-akun"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Username Akun User
                                </label>
                                <input
                                    id="input-username-akun"
                                    type="text"
                                    value={pesertaUsername}
                                    onChange={(e) =>
                                        setPesertaUsername(e.target.value)
                                    }
                                    placeholder="Contoh: asreykhal.faishin"
                                    className="console-input measured !min-h-[36px] bg-white !py-1.5 !text-xs"
                                />
                            </div>

                            <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        htmlFor="input-password-akun"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Password Akun User
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPesertaPassword(
                                                (current) => !current,
                                            )
                                        }
                                        className="text-[11px] font-semibold text-[var(--color-accent)] hover:underline"
                                    >
                                        {showPesertaPassword
                                            ? 'Sembunyikan'
                                            : 'Lihat Password'}
                                    </button>
                                </div>
                                <input
                                    id="input-password-akun"
                                    type={
                                        showPesertaPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    value={pesertaPassword}
                                    onChange={(e) =>
                                        setPesertaPassword(e.target.value)
                                    }
                                    placeholder="Masukkan password akun peserta"
                                    className="console-input measured !min-h-[36px] bg-white !py-1.5 !text-xs"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="space-y-1">
                                <label
                                    htmlFor="input-mulai-magang"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Tanggal Mulai Magang
                                </label>
                                <input
                                    id="input-mulai-magang"
                                    type="date"
                                    value={pesertaTanggalMulai}
                                    onChange={(e) =>
                                        setPesertaTanggalMulai(e.target.value)
                                    }
                                    className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                />
                            </div>
                            <div className="space-y-1">
                                <label
                                    htmlFor="input-selesai-magang"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Tanggal Selesai Magang
                                </label>
                                <input
                                    id="input-selesai-magang"
                                    type="date"
                                    value={pesertaTanggalSelesai}
                                    onChange={(e) =>
                                        setPesertaTanggalSelesai(e.target.value)
                                    }
                                    className="console-input !min-h-[36px] !py-1.5 !text-xs"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--color-rule)] pt-2.5">
                        <button
                            type="button"
                            onClick={() => {
                                const currentNama =
                                    selectedSuratMasukDetail?.narahubung ?? '';
                                setPesertaNama(currentNama);
                                setPesertaUsername(
                                    buildDefaultUsernameFromName(currentNama),
                                );
                                setPesertaPassword('MagangBPS#2026');
                                setPesertaNimNisn('');
                                setPesertaNomorHp(
                                    selectedSuratMasukDetail?.nomorHp ?? '',
                                );
                                setPesertaFormError(null);
                            }}
                            className="console-btn console-btn--sm"
                        >
                            Reset Input
                        </button>
                        <button
                            type="submit"
                            className="console-btn console-btn--primary console-btn--sm"
                        >
                            Simpan Peserta Magang
                        </button>
                    </div>
                </form>
            )}

            {modalOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-arsip-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
                    onClick={() => setModalOpen(false)}
                >
                    <div
                        className="w-full max-w-xl space-y-4 rounded-xl border border-[var(--color-rule)] bg-white p-5 shadow-lg"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-rule)] pb-3">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                                            formJenis === 'masuk'
                                                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                                                : 'border border-amber-200 bg-amber-50 text-amber-800'
                                        }`}
                                    >
                                        {formJenis === 'masuk'
                                            ? 'Arsip Surat Masuk'
                                            : 'Arsip Surat Keluar'}
                                    </span>
                                    <span className="text-xs text-[var(--color-muted)]">
                                        BPS Kabupaten Aceh Utara
                                    </span>
                                </div>
                                <h2
                                    id="modal-arsip-title"
                                    className="mt-1 text-base font-bold text-[var(--color-ink)]"
                                >
                                    {editingArsipId
                                        ? 'Perbarui Data Arsip Surat'
                                        : formJenis === 'masuk'
                                          ? 'Tambah Arsip Surat Permohonan (Surat Masuk)'
                                          : 'Tambah Arsip Surat Balasan (Surat Keluar)'}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="px-2 py-1 text-xs font-semibold text-[var(--color-muted)] hover:text-[var(--color-ink)]"
                            >
                                Tutup
                            </button>
                        </div>

                        {formError && (
                            <div
                                role="alert"
                                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                            >
                                {formError}
                            </div>
                        )}

                        <form
                            onSubmit={handleSimpanArsip}
                            className="space-y-4"
                        >
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="modal-input-nomor-surat"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Nomor Surat
                                </label>
                                <div className="flex items-center gap-2">
                                    <input
                                        id="modal-input-nomor-surat"
                                        type="text"
                                        autoComplete="off"
                                        list={nomorSuratDatalistId}
                                        value={formNomorSurat}
                                        onChange={(e) =>
                                            setFormNomorSurat(e.target.value)
                                        }
                                        placeholder="Ketik nomor surat atau ambil dari daftar..."
                                        className="console-input measured !min-h-[40px] !text-xs"
                                    />
                                    <datalist id={nomorSuratDatalistId}>
                                        {availableNomorReferensi.map((ref) => (
                                            <option
                                                key={ref.nomor}
                                                value={ref.nomor}
                                                label={ref.instansi}
                                            />
                                        ))}
                                    </datalist>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setNomorPickerOpen((prev) => !prev)
                                        }
                                        className="console-btn console-btn--sm !min-h-[40px] shrink-0"
                                    >
                                        <svg
                                            className="h-3.5 w-3.5 shrink-0"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            aria-hidden="true"
                                        >
                                            <circle cx="11" cy="11" r="7" />
                                            <path d="m20 20-3.5-3.5" />
                                        </svg>
                                        <span>Cek/Ambil Nomor</span>
                                    </button>
                                </div>
                                <p className="text-[11px] text-[var(--color-muted)]">
                                    Pilih dari nomor surat permohonan yang sudah
                                    terdaftar atau ketik nomor baru secara
                                    manual.
                                </p>

                                {nomorPickerOpen && (
                                    <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--color-rule-2)] bg-slate-50 p-2.5">
                                        <div className="text-[11px] font-semibold text-[var(--color-ink-2)]">
                                            Klik untuk mengambil nomor surat
                                            terdaftar:
                                        </div>
                                        {availableNomorReferensi.map((ref) => (
                                            <button
                                                key={ref.nomor}
                                                type="button"
                                                onClick={() =>
                                                    handlePickNomorReferensi(
                                                        ref.nomor,
                                                        ref.instansi,
                                                    )
                                                }
                                                className="flex w-full items-center justify-between gap-2 rounded border border-[var(--color-rule)] bg-white px-2.5 py-1.5 text-left text-xs hover:bg-blue-50"
                                            >
                                                <span className="measured font-semibold text-[var(--color-ink)]">
                                                    {ref.nomor}
                                                </span>
                                                <span className="truncate text-[11px] text-[var(--color-muted)]">
                                                    {ref.instansi}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="modal-tanggal-surat"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Tanggal Surat
                                    </label>
                                    <input
                                        id="modal-tanggal-surat"
                                        type="date"
                                        value={formTanggalSurat}
                                        onChange={(e) =>
                                            setFormTanggalSurat(e.target.value)
                                        }
                                        className="console-input !min-h-[40px] !text-xs"
                                    />
                                    <p className="text-[11px] text-[var(--color-muted)]">
                                        Tanggal yang tertera pada lembar surat
                                        permohonan.
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="modal-tanggal-proses"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        {formJenis === 'masuk'
                                            ? 'Tanggal Diterima (Default Hari Ini)'
                                            : 'Tanggal Dikirim (Default Hari Ini)'}
                                    </label>
                                    <input
                                        id="modal-tanggal-proses"
                                        type="date"
                                        value={formTanggalProses}
                                        onChange={(e) =>
                                            setFormTanggalProses(e.target.value)
                                        }
                                        className="console-input !min-h-[40px] !text-xs"
                                    />
                                    <p className="text-[11px] text-[var(--color-muted)]">
                                        Tanggal surat diterima/diproses pegawai
                                        BPS Aceh Utara.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="modal-input-instansi"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    {formJenis === 'masuk'
                                        ? 'Pengirim (Asal Sekolah / Kampus)'
                                        : 'Instansi Tujuan Surat Balasan'}
                                </label>
                                <input
                                    id="modal-input-instansi"
                                    type="text"
                                    list={instansiDatalistId}
                                    value={formInstansi}
                                    onChange={(e) =>
                                        setFormInstansi(e.target.value)
                                    }
                                    placeholder="Pilih atau ketik nama Perguruan Tinggi / SMK..."
                                    className="console-input !min-h-[40px] !text-xs"
                                />
                                <datalist id={instansiDatalistId}>
                                    {allInstitutionOptions.map((inst) => (
                                        <option key={inst} value={inst} />
                                    ))}
                                </datalist>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="modal-input-narahubung"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Narahubung
                                    </label>
                                    <input
                                        id="modal-input-narahubung"
                                        type="text"
                                        value={formNarahubung}
                                        onChange={(e) =>
                                            setFormNarahubung(e.target.value)
                                        }
                                        placeholder="Nama dosen / guru / staf pengirim"
                                        className="console-input !min-h-[40px] !text-xs"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="modal-input-nomor-hp"
                                        className="block text-xs font-semibold text-[var(--color-ink)]"
                                    >
                                        Nomor HP
                                    </label>
                                    <input
                                        id="modal-input-nomor-hp"
                                        type="tel"
                                        value={formNomorHp}
                                        onChange={(e) =>
                                            setFormNomorHp(e.target.value)
                                        }
                                        placeholder="0812xxxxxxxx"
                                        className="console-input !min-h-[40px] !text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label
                                    htmlFor="modal-input-softcopy"
                                    className="block text-xs font-semibold text-[var(--color-ink)]"
                                >
                                    Link Soft Copy Surat (Opsional)
                                </label>
                                <div className="relative">
                                    <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--color-muted)]">
                                        <svg
                                            className="h-4 w-4"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            aria-hidden="true"
                                        >
                                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                                        </svg>
                                    </span>
                                    <input
                                        id="modal-input-softcopy"
                                        type="url"
                                        value={formSoftCopyUrl}
                                        onChange={(e) =>
                                            setFormSoftCopyUrl(e.target.value)
                                        }
                                        placeholder="Tempel link Google Drive / Cloud (Opsional)"
                                        className="console-input !min-h-[40px] !pl-9 !text-xs"
                                    />
                                </div>
                                <p className="text-[11px] text-[var(--color-muted)]">
                                    Tempel link Google Drive / Cloud (Opsional).
                                    Di tabel akan otomatis tampil sebagai tombol
                                    Buka Dokumen.
                                </p>
                            </div>

                            <div className="flex items-center justify-end gap-2.5 border-t border-[var(--color-rule)] pt-3">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="console-btn console-btn--sm"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="console-btn console-btn--primary console-btn--sm"
                                >
                                    Simpan Arsip
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
