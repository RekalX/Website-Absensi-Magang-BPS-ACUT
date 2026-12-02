import { useMemo, useState } from 'react';
import {
    KAMPUS_ACEH_LIST,
    type KelolaMagangSubMenu,
    loadSavedArsipSurat,
    loadSavedPesertaMagang,
    SMK_ACEH_UTARA_LIST,
} from '@/components/kelola-magang-workspace';

interface MasterPartnerWorkspaceProps {
    onNavigateMenu: (menu: KelolaMagangSubMenu) => void;
}

interface PartnerItem {
    nama: string;
    jenjang: 'Perguruan Tinggi' | 'SMK';
    unitCountLabel: string;
    programs: string[];
    suratCount: number;
    pesertaCount: number;
}

export default function MasterPartnerWorkspace({
    onNavigateMenu,
}: MasterPartnerWorkspaceProps) {
    const [jenjangFilter, setJenjangFilter] = useState<
        'semua' | 'Perguruan Tinggi' | 'SMK'
    >('semua');
    const [searchQuery, setSearchQuery] = useState('');

    const partners = useMemo<PartnerItem[]>(() => {
        const arsipList = loadSavedArsipSurat();
        const pesertaList = loadSavedPesertaMagang();

        const countSurat = (instansi: string) =>
            arsipList.filter(
                (item) =>
                    item.instansi.trim().toLowerCase() ===
                    instansi.trim().toLowerCase(),
            ).length;

        const countPeserta = (instansi: string) =>
            pesertaList.filter(
                (item) =>
                    item.instansi.trim().toLowerCase() ===
                    instansi.trim().toLowerCase(),
            ).length;

        const kampusItems: PartnerItem[] = KAMPUS_ACEH_LIST.map((kampus) => {
            const fakultasNames = Object.keys(kampus.fakultas);
            const prodiList = Object.values(kampus.fakultas).flat();
            return {
                nama: kampus.nama,
                jenjang: 'Perguruan Tinggi',
                unitCountLabel: `${fakultasNames.length} Fakultas, ${prodiList.length} Prodi`,
                programs: prodiList,
                suratCount: countSurat(kampus.nama),
                pesertaCount: countPeserta(kampus.nama),
            };
        });

        const smkItems: PartnerItem[] = SMK_ACEH_UTARA_LIST.map((smk) => ({
            nama: smk.nama,
            jenjang: 'SMK',
            unitCountLabel: `${smk.jurusan.length} Jurusan`,
            programs: smk.jurusan,
            suratCount: countSurat(smk.nama),
            pesertaCount: countPeserta(smk.nama),
        }));

        return [...kampusItems, ...smkItems];
    }, []);

    const filteredPartners = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return partners.filter((partner) => {
            if (
                jenjangFilter !== 'semua' &&
                partner.jenjang !== jenjangFilter
            ) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                partner.nama.toLowerCase().includes(q) ||
                partner.programs.some((p) => p.toLowerCase().includes(q))
            );
        });
    }, [partners, jenjangFilter, searchQuery]);

    const totalKampus = KAMPUS_ACEH_LIST.length;
    const totalSmk = SMK_ACEH_UTARA_LIST.length;

    return (
        <div className="space-y-5">
            <section className="rounded-xl border border-[var(--color-rule)] bg-white p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                        <h2 className="text-base font-bold text-[var(--color-ink)]">
                            Daftar Mitra Pendidikan Terdaftar
                        </h2>
                        <p className="text-xs text-[var(--color-muted)]">
                            Referensi instansi Perguruan Tinggi di Aceh dan SMK
                            di Kabupaten Aceh Utara yang terhubung ke arsip
                            surat dan formulir peserta magang.
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => onNavigateMenu('surat-masuk')}
                            className="console-btn console-btn--sm"
                        >
                            Arsip Surat Masuk
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigateMenu('peserta-magang')}
                            className="console-btn console-btn--primary console-btn--sm"
                        >
                            Input Peserta Magang
                        </button>
                    </div>
                </div>
            </section>

            <section className="space-y-3 rounded-xl border border-[var(--color-rule)] bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {(
                            [
                                {
                                    key: 'semua',
                                    label: `Semua Mitra (${partners.length})`,
                                },
                                {
                                    key: 'Perguruan Tinggi',
                                    label: `Perguruan Tinggi (${totalKampus})`,
                                },
                                {
                                    key: 'SMK',
                                    label: `SMK (${totalSmk})`,
                                },
                            ] as const
                        ).map((tab) => {
                            const active = jenjangFilter === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setJenjangFilter(tab.key)}
                                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                        active
                                            ? 'border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                                            : 'border-[var(--color-rule)] bg-white text-[var(--color-muted)] hover:bg-slate-50 hover:text-[var(--color-ink)]'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="w-full sm:max-w-xs">
                        <label
                            htmlFor="search-master-partner"
                            className="sr-only"
                        >
                            Cari nama instansi atau jurusan
                        </label>
                        <input
                            id="search-master-partner"
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari instansi atau program studi..."
                            className="console-input !min-h-[40px] !text-xs"
                        />
                    </div>
                </div>

                {filteredPartners.length === 0 ? (
                    <div className="space-y-2 py-8 text-center">
                        <p className="text-sm font-semibold text-[var(--color-ink)]">
                            Instansi mitra tidak ditemukan.
                        </p>
                        <p className="text-xs text-[var(--color-muted)]">
                            Ubah kata kunci pencarian atau pilih kategori
                            jenjang lainnya.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchQuery('');
                                setJenjangFilter('semua');
                            }}
                            className="console-btn console-btn--sm"
                        >
                            Reset Pencarian
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {filteredPartners.map((partner) => (
                            <article
                                key={partner.nama}
                                className="space-y-2.5 rounded-xl border border-[var(--color-rule)] p-4"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <h3 className="truncate text-sm font-bold text-[var(--color-ink)]">
                                            {partner.nama}
                                        </h3>
                                        <p className="text-xs text-[var(--color-muted)]">
                                            {partner.unitCountLabel}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                            partner.jenjang ===
                                            'Perguruan Tinggi'
                                                ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                                                : 'border border-amber-200 bg-amber-50 text-amber-800'
                                        }`}
                                    >
                                        {partner.jenjang}
                                    </span>
                                </div>

                                <p className="line-clamp-2 text-xs text-[var(--color-ink-2)]">
                                    {partner.programs.join(', ')}
                                </p>

                                <div className="flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-2 text-xs text-[var(--color-muted)]">
                                    <span className="measured">
                                        Arsip surat: {partner.suratCount}
                                    </span>
                                    <span className="measured">
                                        Peserta terdaftar:{' '}
                                        {partner.pesertaCount}
                                    </span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
