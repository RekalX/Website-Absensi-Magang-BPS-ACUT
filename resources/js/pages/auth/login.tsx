import { Head, router } from '@inertiajs/react';
import { CSSProperties, FormEvent, useState } from 'react';
import { authenticateFrontendUser, authenticateWithGoogle } from '@/lib/auth';

interface LoginProps {
    status?: string;
}

const revealStep = (index: number): CSSProperties =>
    ({ '--i': index }) as CSSProperties;

function EyeIcon({ hidden }: { hidden: boolean }) {
    return (
        <svg
            className="h-[18px] w-[18px]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {hidden && <path d="M4 4l16 16" />}
        </svg>
    );
}

export default function Login({ status }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [errors, setErrors] = useState<{
        identifier?: string;
        password?: string;
    }>({});

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        setErrors({});
        setProcessing(true);

        const result = authenticateFrontendUser(identifier, password, remember);
        setProcessing(false);

        if (!result.ok) {
            setPassword('');
            setErrors({ [result.field]: result.message });
            return;
        }

        router.visit('/dashboard');
    };

    const handleGoogleLogin = () => {
        setErrors({});
        setProcessing(true);
        const result = authenticateWithGoogle(identifier);
        setProcessing(false);

        if (!result.ok) {
            setErrors({ identifier: result.message });
            return;
        }

        router.visit('/dashboard');
    };

    return (
        <div className="login-page-fade relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[var(--color-paper-2)] p-4 text-[var(--color-ink)] sm:p-6">
            <Head title="Otentikasi Masuk: SIMAGANG BPS Kabupaten Aceh Utara" />

            <div aria-hidden="true" className="login-blob login-blob--top" />
            <div aria-hidden="true" className="login-blob login-blob--bottom" />

            <main className="login-card-enter login-glass grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-white/70 md:grid-cols-2">
                <section className="login-brand-panel relative flex flex-col items-center justify-center gap-5 overflow-hidden px-6 py-8 text-center sm:px-8 md:min-h-[540px] md:py-10">
                    <div
                        className="login-reveal relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-white/25 bg-white/10"
                        style={revealStep(0)}
                    >
                        <img
                            src="/logo_bps.png"
                            alt="Logo BPS"
                            width={28}
                            height={28}
                            className="h-7 w-7 object-contain"
                        />
                    </div>

                    <div
                        className="login-reveal relative z-10 space-y-2"
                        style={revealStep(1)}
                    >
                        <p className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                            SIMAGANG
                        </p>
                        <p className="mx-auto max-w-xs text-sm leading-relaxed text-blue-100">
                            Sistem Informasi Presensi & Logbook Mahasiswa
                            Magang Badan Pusat Statistik Kabupaten Aceh Utara.
                        </p>
                    </div>

                    <div
                        className="login-reveal relative z-10 hidden w-full max-w-xs grid-cols-2 gap-3 md:grid"
                        style={revealStep(2)}
                    >
                        <div className="space-y-1 rounded-xl border border-white/15 bg-white/10 p-3 text-left">
                            <div className="text-xs font-medium text-blue-100">
                                Check-In
                            </div>
                            <div className="measured text-lg font-semibold text-white">
                                07:30 WIB
                            </div>
                            <div className="text-xs leading-snug text-blue-100">
                                Batas 08:00 WIB
                            </div>
                        </div>

                        <div className="space-y-1 rounded-xl border border-white/15 bg-white/10 p-3 text-left">
                            <div className="text-xs font-medium text-blue-100">
                                Check-Out
                            </div>
                            <div className="measured text-lg font-semibold text-white">
                                16:00 WIB
                            </div>
                            <div className="text-xs leading-snug text-blue-100">
                                Wajib Check-In harian
                            </div>
                        </div>
                    </div>
                </section>

                <section className="flex flex-col justify-center px-6 py-8 sm:px-10 md:py-10">
                    <div className="mx-auto w-full max-w-sm space-y-5">
                        <div
                            className="login-reveal space-y-1.5"
                            style={revealStep(1)}
                        >
                            <h1 className="text-xl font-bold sm:text-2xl">
                                Masuk
                            </h1>
                            <p className="text-sm text-[var(--color-muted)]">
                                Gunakan akun resmi yang terdaftar di SIMAGANG
                                BPS Aceh Utara.
                            </p>
                        </div>

                        {status && (
                            <div
                                role="status"
                                className="login-alert-enter rounded-[var(--radius-pill)] border border-[var(--color-ok)] bg-[var(--color-ok-soft)] p-3.5 text-xs text-[var(--color-ink)]"
                            >
                                {status}
                            </div>
                        )}

                        {errors.identifier && (
                            <div
                                role="alert"
                                className="login-alert-enter space-y-1 rounded-[var(--radius-pill)] border border-[var(--color-bad)] bg-[var(--color-bad-soft)] p-3.5"
                            >
                                <div className="text-xs font-medium text-[var(--color-bad)]">
                                    Akses Ditolak oleh Sistem
                                </div>
                                <p className="text-xs leading-relaxed text-[var(--color-ink)]">
                                    {errors.identifier}
                                </p>
                            </div>
                        )}

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4"
                            noValidate
                        >
                            <div
                                className="login-reveal space-y-1.5"
                                style={revealStep(2)}
                            >
                                <label
                                    htmlFor="identifier"
                                    className="console-label block"
                                >
                                    Email atau Username
                                </label>
                                <input
                                    id="identifier"
                                    name="identifier"
                                    type="text"
                                    required
                                    autoFocus
                                    autoComplete="username"
                                    value={identifier}
                                    onChange={(e) =>
                                        setIdentifier(e.target.value)
                                    }
                                    aria-invalid={Boolean(errors.identifier)}
                                    placeholder="Masukkan username atau email"
                                    className="console-input"
                                />
                            </div>

                            <div
                                className="login-reveal space-y-1.5"
                                style={revealStep(3)}
                            >
                                <label
                                    htmlFor="password"
                                    className="console-label block"
                                >
                                    Kata Sandi
                                </label>
                                <div className="relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        required
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(e) =>
                                            setPassword(e.target.value)
                                        }
                                        aria-invalid={Boolean(errors.password)}
                                        placeholder="Masukkan kata sandi"
                                        className="console-input pr-12"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword((prev) => !prev)
                                        }
                                        aria-label={
                                            showPassword
                                                ? 'Sembunyikan kata sandi'
                                                : 'Tampilkan kata sandi'
                                        }
                                        aria-pressed={showPassword}
                                        className="absolute top-0 right-0 flex h-11 w-11 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-[var(--color-muted)] transition-colors hover:text-[var(--color-ink)] focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
                                    >
                                        <EyeIcon hidden={showPassword} />
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="text-xs text-[var(--color-bad)]">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            <label
                                htmlFor="remember"
                                className="login-reveal inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--color-ink-2)] select-none"
                                style={revealStep(4)}
                            >
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    checked={remember}
                                    onChange={(e) =>
                                        setRemember(e.target.checked)
                                    }
                                    className="h-4 w-4 rounded-[4px] border border-[var(--color-rule-2)] accent-[var(--color-accent)]"
                                />
                                <span>Ingat sesi di perangkat ini</span>
                            </label>

                            <div
                                className="login-reveal space-y-3 pt-1"
                                style={revealStep(5)}
                            >
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="console-btn console-btn--primary w-full"
                                >
                                    {processing
                                        ? 'Memverifikasi Sesi...'
                                        : 'Masuk ke Sistem'}
                                </button>

                                <div className="relative flex items-center py-1">
                                    <div className="flex-grow border-t border-[var(--color-rule)]" />
                                    <span className="console-caption mx-3 shrink">
                                        atau
                                    </span>
                                    <div className="flex-grow border-t border-[var(--color-rule)]" />
                                </div>

                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={handleGoogleLogin}
                                    className="console-btn inline-flex w-full items-center justify-center gap-2.5"
                                >
                                    <svg
                                        className="h-4 w-4 shrink-0"
                                        viewBox="0 0 24 24"
                                        aria-hidden="true"
                                    >
                                        <path
                                            fill="#4285F4"
                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                        />
                                        <path
                                            fill="#34A853"
                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                        />
                                        <path
                                            fill="#FBBC05"
                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                        />
                                        <path
                                            fill="#EA4335"
                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                        />
                                    </svg>
                                    <span>Masuk dengan Google (Khusus Karyawan)</span>
                                </button>
                            </div>
                        </form>

                        <p
                            className="login-reveal border-t border-[var(--color-rule)] pt-4 text-xs leading-relaxed text-[var(--color-muted)]"
                            style={revealStep(6)}
                        >
                            Pendaftaran peserta baru wajib melalui verifikasi
                            dan persetujuan Mentor Magang sebelum akun
                            diaktifkan.
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
