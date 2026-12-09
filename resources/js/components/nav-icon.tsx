import {
    type ReactNode,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export type NavIconName =
    | 'dashboard'
    | 'beranda'
    | 'master-partner'
    | 'kelola-user'
    | 'kelola-magang'
    | 'surat-masuk'
    | 'surat-keluar'
    | 'peserta-magang'
    | 'acc-absen'
    | 'absen-harian'
    | 'izin'
    | 'profil'
    | 'chevron-down'
    | 'chevron-left'
    | 'panel-toggle'
    | 'menu'
    | 'logout';

const NAV_ICON_PATHS: Record<NavIconName, ReactNode> = {
    dashboard: (
        <>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </>
    ),
    beranda: (
        <>
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
        </>
    ),
    'master-partner': (
        <>
            <path d="M3 21h18" />
            <path d="M5 21V7l7-4 7 4v14" />
            <path d="M9 11h1" />
            <path d="M14 11h1" />
            <path d="M9 15h1" />
            <path d="M14 15h1" />
            <path d="M10 21v-3a2 2 0 1 1 4 0v3" />
        </>
    ),
    'kelola-user': (
        <>
            <circle cx="9" cy="7.5" r="3" />
            <path d="M3 19.5v-1a4.5 4.5 0 0 1 4.5-4.5h3A4.5 4.5 0 0 1 15 18.5v1" />
            <circle cx="17" cy="8.5" r="2.2" />
            <path d="M17.5 14a3.5 3.5 0 0 1 3.5 3.5v2" />
        </>
    ),
    'kelola-magang': (
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    ),
    'surat-masuk': (
        <>
            <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
            <path d="M4 14h4.5l1.2 2h4.6l1.2-2H20" />
            <path d="M12 7v4.5" />
            <path d="m9.5 9.5 2.5 2.5 2.5-2.5" />
        </>
    ),
    'surat-keluar': (
        <>
            <path d="M21 3 10 14" />
            <path d="m21 3-6.5 18-3.5-7.5L3.5 10 21 3Z" />
        </>
    ),
    'peserta-magang': (
        <>
            <path d="m2 10 10-5 10 5-10 5-10-5Z" />
            <path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5" />
            <path d="M22 10v6" />
        </>
    ),
    'acc-absen': (
        <>
            <rect x="8" y="2.5" width="8" height="3.5" rx="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v13.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="m9 14 2 2 4-4" />
        </>
    ),
    'absen-harian': (
        <>
            <rect x="3" y="4.5" width="18" height="16.5" rx="2" />
            <path d="M16 2.5v4" />
            <path d="M8 2.5v4" />
            <path d="M3 9.5h18" />
            <path d="m9 15 2 2 4-4" />
        </>
    ),
    izin: (
        <>
            <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" />
            <path d="M14 3v6h6" />
            <path d="M8 13h8" />
            <path d="M8 17h5" />
        </>
    ),
    profil: (
        <>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="11" r="2" />
            <path d="M6.5 16c.5-1.4 1.5-2 2.5-2s2 .6 2.5 2" />
            <path d="M14.5 10h3.5" />
            <path d="M14.5 14h3.5" />
        </>
    ),
    'chevron-down': <path d="m6 9 6 6 6-6" />,
    'chevron-left': <path d="m15 18-6-6 6-6" />,
    'panel-toggle': (
        <>
            <rect x="3" y="4" width="18" height="16" rx="2.5" />
            <path d="M9 4v16" />
        </>
    ),
    menu: (
        <>
            <path d="M4 6h16" />
            <path d="M4 12h16" />
            <path d="M4 18h16" />
        </>
    ),
    logout: (
        <>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="m16 17 5-5-5-5" />
            <path d="M21 12H9" />
        </>
    ),
};

interface NavIconProps {
    name: NavIconName;
    className?: string;
}

export default function NavIcon({
    name,
    className = 'h-4 w-4 shrink-0',
}: NavIconProps) {
    return (
        <svg
            className={className}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {NAV_ICON_PATHS[name]}
        </svg>
    );
}

interface SidebarEdgeToggleProps {
    isExpanded: boolean;
    onClick: () => void;
}

export function SidebarEdgeToggle({
    isExpanded,
    onClick,
}: SidebarEdgeToggleProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            data-open={isExpanded}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Perkecil Sidebar Menu' : 'Perluas Sidebar Menu'}
            title={isExpanded ? 'Perkecil Sidebar' : 'Perluas Sidebar'}
            className="sidebar-edge-toggle"
        >
            <span className="sidebar-edge-toggle-chip" aria-hidden="true">
                <NavIcon
                    name="chevron-left"
                    className="sidebar-edge-arrow h-3.5 w-3.5"
                />
            </span>
        </button>
    );
}

interface SidebarNavTrackProps {
    ariaLabel: string;
    activeKey: string;
    isExpanded: boolean;
    submenuOpen?: boolean;
    children: ReactNode;
}

interface PuckState {
    x: number;
    y: number;
    width: number;
    height: number;
    visible: boolean;
}

export function SidebarNavTrack({
    ariaLabel,
    activeKey,
    isExpanded,
    submenuOpen,
    children,
}: SidebarNavTrackProps) {
    const navRef = useRef<HTMLElement | null>(null);
    const prevExpandedRef = useRef(isExpanded);
    const [animated, setAnimated] = useState(false);
    const [puck, setPuck] = useState<PuckState>({
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        visible: false,
    });

    const measure = () => {
        const navEl = navRef.current;
        if (!navEl) {
            return;
        }
        const activeEl = navEl.querySelector<HTMLElement>('[data-active="true"]');
        if (!activeEl) {
            setPuck((prev) =>
                prev.visible ? { ...prev, visible: false } : prev,
            );
            return;
        }
        const navRect = navEl.getBoundingClientRect();
        const activeRect = activeEl.getBoundingClientRect();
        const x = Math.round(activeRect.left - navRect.left + navEl.scrollLeft);
        const y = Math.round(activeRect.top - navRect.top + navEl.scrollTop);
        const width = Math.round(activeRect.width);
        const height = Math.round(activeRect.height);
        const visible = width > 0 && height > 0;

        setPuck((prev) => {
            if (
                prev.x === x &&
                prev.y === y &&
                prev.width === width &&
                prev.height === height &&
                prev.visible === visible
            ) {
                return prev;
            }
            return { x, y, width, height, visible };
        });
    };

    useIsomorphicLayoutEffect(() => {
        let rafId = 0;
        const expandedChanged = prevExpandedRef.current !== isExpanded;
        prevExpandedRef.current = isExpanded;

        if (expandedChanged || !animated) {
            setAnimated(false);
            measure();
            rafId = window.requestAnimationFrame(() => {
                measure();
                setAnimated(true);
            });
        } else {
            measure();
        }

        return () => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
            }
        };
    }, [activeKey, isExpanded, submenuOpen]);

    useEffect(() => {
        const navEl = navRef.current;
        if (!navEl) {
            return;
        }

        let rafId = 0;
        const scheduleMeasure = () => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
            }
            rafId = window.requestAnimationFrame(() => {
                measure();
            });
        };

        const ro =
            typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(scheduleMeasure)
                : null;
        if (ro) {
            ro.observe(navEl);
            navEl
                .querySelectorAll<HTMLElement>('.nav-submenu-inner')
                .forEach((el) => ro.observe(el));
        }

        const handleTransitionEnd = () => scheduleMeasure();
        navEl.addEventListener('transitionend', handleTransitionEnd);
        navEl.addEventListener('animationend', handleTransitionEnd);
        window.addEventListener('resize', scheduleMeasure);

        return () => {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
            }
            ro?.disconnect();
            navEl.removeEventListener('transitionend', handleTransitionEnd);
            navEl.removeEventListener('animationend', handleTransitionEnd);
            window.removeEventListener('resize', scheduleMeasure);
        };
    }, [isExpanded]);

    return (
        <nav
            ref={navRef}
            className="sidebar-nav-track"
            aria-label={ariaLabel}
            data-puck-ready={puck.visible}
        >
            <span
                className="sidebar-active-puck"
                aria-hidden="true"
                data-animated={animated}
                style={{
                    width: `${puck.width}px`,
                    height: `${puck.height}px`,
                    opacity: puck.visible ? 1 : 0,
                    transform: `translate3d(${puck.x}px, ${puck.y}px, 0)`,
                }}
            />
            {children}
        </nav>
    );
}
