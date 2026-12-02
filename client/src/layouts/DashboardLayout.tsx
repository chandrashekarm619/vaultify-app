import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  Ellipsis,
  HeartPulse,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogOut,
  Moon,
  Plus,
  PlusCircle,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Vault,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { useToast } from "@/hooks/useToast";
import { VaultifyLogo } from "@/components/ui/VaultifyLogo";
import { Avatar, E_INOUT, E_OUT } from "@/components/ui/MotionPrimitives";
import type { NavView, SecurityAlert } from "@/types/vault";

interface NavItem {
  id: NavView | "logout";
  label: string;
  icon: LucideIcon;
}

const NAV_GROUPS: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: "vault",
    label: "Vault",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "vault", label: "My Vault", icon: Vault },
      { id: "add-password", label: "Add Password", icon: PlusCircle },
      { id: "generator", label: "Password Generator", icon: KeyRound },
      { id: "security-center", label: "Security Center", icon: ShieldCheck },
      { id: "password-health", label: "Password Health", icon: HeartPulse },
    ],
  },
  {
    id: "general",
    label: "Account",
    items: [
      { id: "settings", label: "Settings", icon: Settings },
      { id: "help", label: "Help & Support", icon: LifeBuoy },
      { id: "logout", label: "Logout", icon: LogOut },
    ],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

export function DashboardLayout({
  view,
  onNavigate,
  searchQuery,
  onSearchChange,
  children,
}: {
  view: NavView;
  onNavigate: (v: NavView) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  children: ReactNode;
}) {
  const { user, entries, healthReport, lockVault, logoutAccount } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [trayOpen, setTrayOpen] = useState(false);
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(() => new Set());
  const boardRef = useRef<HTMLElement | null>(null);
  const bellRef = useRef<HTMLButtonElement | null>(null);

  const alerts = healthReport.alerts;
  const unreadAlerts = alerts.filter((a) => !dismissedAlerts.has(a.id));
  const dark = theme === "dark";
  const firstName = user?.name?.split(" ")[0] || "User";

  const go = (target: NavView | "logout") => {
    setTrayOpen(false);
    if (target === "logout") {
      logoutAccount().then(() => showToast("Signed out and vault key cleared"));
      return;
    }
    if (target === view) return;
    onNavigate(target);
    boardRef.current?.scrollTo({ top: 0 });
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      window.scrollTo({ top: 0 });
    }
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-[100rem] gap-[14px] p-2.5 sm:p-[14px] lg:h-[100dvh] lg:min-h-0 lg:overflow-hidden">
      <Sidebar
        view={view}
        onGo={go}
        vaultCount={entries.length}
        issueCount={healthReport.weakCount + healthReport.reusedCount}
        overallScore={healthReport.overallScore}
        onLock={() => {
          lockVault();
          showToast("Vault locked");
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-[14px] lg:min-h-0">
        {/* Fernly-style rounded Header */}
        <motion.header
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: E_OUT, delay: 0.05 }}
          className="relative z-30 flex items-center gap-2 rounded-[22px] bg-muted p-2.5 sm:gap-3 sm:rounded-[26px] sm:px-4 sm:py-3"
        >
          <span className="grid h-11 w-11 flex-none place-items-center lg:hidden" title="Vaultify">
            <VaultifyLogo className="h-9 w-9 text-[var(--fy-mark)]" />
            <span className="sr-only">Vaultify</span>
          </span>

          {/* Welcome back greeting on desktop */}
          <div className="hidden xl:block pr-2">
            <p className="text-[13.5px] font-semibold leading-tight tracking-[-0.01em]">
              Welcome back, {firstName}
            </p>
            <p className="text-[11.5px] text-muted-foreground">AES-256-GCM vault unlocked</p>
          </div>

          {/* Search bar */}
          <form
            role="search"
            className="relative min-w-0 flex-1 sm:max-w-[340px]"
            onSubmit={(e) => {
              e.preventDefault();
              if (view !== "vault" && searchQuery.trim()) go("vault");
            }}
          >
            <label htmlFor="vf-search" className="sr-only">
              Search saved credentials
            </label>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground sm:h-5 sm:w-5"
              aria-hidden="true"
            />
            <input
              id="vf-search"
              type="search"
              autoComplete="off"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onSearchChange("");
              }}
              placeholder="Search vault credentials..."
              className="h-11 w-full rounded-full border-0 bg-card pl-10 pr-4 text-[14.5px] text-foreground outline-none placeholder:text-[var(--fy-faint)] focus-visible:shadow-[0_0_0_3px_var(--muted),0_0_0_5px_var(--fy-600)] sm:h-12 sm:pl-12 [&::-webkit-search-cancel-button]:hidden"
            />
          </form>

          {/* Header actions */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => go("add-password")}
              className="fy-primary fy-focus hidden h-11 items-center gap-2 rounded-full px-4 text-sm font-medium md:inline-flex"
            >
              <Plus className="h-4 w-4" />
              Add Password
            </button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              onClick={() => {
                lockVault();
                showToast("Vault locked");
              }}
              aria-label="Lock vault"
              title="Lock vault"
              className="fy-focus grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
            >
              <Lock className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -2 }}
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
              className="fy-focus relative grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-card sm:h-12 sm:w-12"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ y: 8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -8, opacity: 0 }}
                  transition={{ duration: 0.28, ease: E_OUT }}
                >
                  {dark ? (
                    <Sun className="h-5 w-5" strokeWidth={1.8} />
                  ) : (
                    <Moon className="h-5 w-5" strokeWidth={1.8} />
                  )}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <div className="sm:relative">
              <motion.button
                ref={bellRef}
                type="button"
                whileHover={{ y: -2 }}
                onClick={() => setTrayOpen((o) => !o)}
                aria-expanded={trayOpen}
                aria-label={
                  unreadAlerts.length
                    ? `Security notifications, ${unreadAlerts.length} alerts`
                    : "Security notifications"
                }
                className="fy-focus relative grid h-11 w-11 place-items-center rounded-full bg-card sm:h-12 sm:w-12"
              >
                <Bell className="h-5 w-5" strokeWidth={1.8} />
                <AnimatePresence>
                  {unreadAlerts.length > 0 ? (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      aria-hidden="true"
                      className="absolute right-[11px] top-[10px] h-2 w-2 rounded-full bg-[var(--fy-rose)] shadow-[0_0_0_2px_var(--card)] sm:right-[13px] sm:top-3"
                    />
                  ) : null}
                </AnimatePresence>
              </motion.button>

              <AnimatePresence>
                {trayOpen ? (
                  <AlertTray
                    alerts={alerts}
                    dismissed={dismissedAlerts}
                    bellRef={bellRef}
                    onClose={() => setTrayOpen(false)}
                    onMarkAllRead={() =>
                      setDismissedAlerts(new Set(alerts.map((a) => a.id)))
                    }
                    onOpen={(a) => {
                      setDismissedAlerts((prev) => new Set(prev).add(a.id));
                      go(a.targetView);
                    }}
                  />
                ) : null}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={() => go("settings")}
              aria-label={`Account settings for ${user?.name || "User"}`}
              className="fy-focus hidden items-center gap-2.5 rounded-full py-0.5 pl-0.5 pr-1.5 text-left sm:flex"
            >
              <Avatar name={user?.name || "VF"} tint="#cdeedb" size={42} />
              <span className="hidden 2xl:grid">
                <span className="max-w-[160px] truncate text-[14.5px] font-medium leading-tight">
                  {user?.name}
                </span>
                <span className="max-w-[160px] truncate text-[12.5px] text-muted-foreground">
                  {user?.email}
                </span>
              </span>
            </button>
          </div>
        </motion.header>

        {/* Scrollable Fernly Main Panel */}
        <motion.main
          ref={(el: HTMLElement | null) => {
            boardRef.current = el;
          }}
          layoutScroll
          aria-labelledby={`vf-h-${view}`}
          className="fy-scroll min-w-0 flex-1 rounded-[22px] bg-muted px-2.5 pb-28 pt-6 sm:rounded-[26px] sm:px-[22px] lg:min-h-0 lg:overflow-y-auto lg:pb-[22px]"
        >
          {children}
        </motion.main>
      </div>

      <TabBar view={view} onGo={go} vaultCount={entries.length} />
    </div>
  );
}

function Sidebar({
  view,
  onGo,
  vaultCount,
  issueCount,
  overallScore,
  onLock,
}: {
  view: NavView;
  onGo: (v: NavView | "logout") => void;
  vaultCount: number;
  issueCount: number;
  overallScore: number;
  onLock: () => void;
}) {
  const reduce = useReducedMotion();
  const [scope, run] = useAnimate<HTMLSpanElement>();
  const refs = useRef<Partial<Record<NavView | "logout", HTMLButtonElement | null>>>({});
  const lastY = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = refs.current[view];
    const rail = scope.current;
    if (!el || !rail) return;
    const y = el.offsetTop + (el.offsetHeight - 40) / 2;
    if (lastY.current === null || reduce) {
      run(rail, { y, opacity: 1 }, { duration: 0 });
      if (lastY.current === null && !reduce) {
        run(rail, { scaleY: [0, 1] }, { duration: 0.55, delay: 0.35, ease: E_OUT });
      }
    } else {
      run(rail, { y }, { duration: 0.45, ease: E_INOUT });
    }
    lastY.current = y;
  }, [view, reduce, run, scope]);

  return (
    <motion.aside
      aria-label="Primary"
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.65, ease: E_OUT }}
      className="fy-scroll hidden h-full w-[236px] flex-none flex-col overflow-y-auto overscroll-contain rounded-[26px] bg-muted pb-[18px] pt-[22px] lg:flex xl:w-[260px]"
    >
      <div className="flex items-center gap-3 px-[24px]">
        <VaultifyLogo className="h-10 w-10 text-[var(--fy-mark)]" />
        <div className="min-w-0">
          <span className="block truncate text-[21px] font-semibold leading-none tracking-[-0.03em]">
            Vaultify
          </span>
          <span className="mt-1 block truncate text-[11px] text-muted-foreground">
            Your passwords. One secure vault.
          </span>
        </div>
      </div>

      <div className="relative mt-6">
        <span
          ref={scope}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[1] h-10 w-[5px] origin-center rounded-r-md bg-[var(--fy-700)] opacity-0"
        />
        {NAV_GROUPS.map((g, gi) => (
          <nav key={g.id} aria-labelledby={`vf-nav-${g.id}`} className={gi ? "mt-5" : ""}>
            <p
              id={`vf-nav-${g.id}`}
              className="px-7 pb-2.5 text-xs font-medium uppercase tracking-[0.06em] text-[var(--fy-faint)]"
            >
              {g.label}
            </p>
            <ul>
              {g.items.map((n) => {
                const on = n.id === view;
                const Icon = n.icon;
                const isLogout = n.id === "logout";
                return (
                  <li key={n.id}>
                    <button
                      ref={(el) => {
                        refs.current[n.id] = el;
                      }}
                      type="button"
                      aria-current={on ? "page" : undefined}
                      onClick={() => onGo(n.id)}
                      className={`fy-focus-in relative flex w-full items-center gap-3.5 px-7 py-2.5 text-left text-[15px] transition-colors duration-200 ${
                        on
                          ? "font-semibold text-foreground"
                          : isLogout
                            ? "text-muted-foreground hover:text-[var(--fy-rose)]"
                            : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Icon
                        className={`h-[20px] w-[20px] flex-none transition-colors ${
                          on ? "text-[var(--fy-mark)]" : ""
                        }`}
                        strokeWidth={1.75}
                      />
                      <span className="truncate">{n.label}</span>
                      {n.id === "vault" ? (
                        <motion.span
                          key={vaultCount}
                          initial={{ scale: 0.7 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                          className="ml-auto rounded-md bg-[var(--fy-950)] px-[7px] py-0.5 text-[10.5px] font-semibold text-[#f0f7f2]"
                        >
                          {vaultCount}
                        </motion.span>
                      ) : null}
                      {n.id === "security-center" && issueCount > 0 ? (
                        <span className="ml-auto rounded-md bg-[var(--fy-rose-bg)] px-[7px] py-0.5 text-[10.5px] font-semibold text-[var(--fy-rose)]">
                          {issueCount}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>

      {/* Fernly swirl widget adapted for Zero-Knowledge Vault Status */}
      <div className="fy-swirl mx-[18px] mt-5 rounded-[20px] px-4 pb-4 pt-[18px]">
        <span className="grid h-[26px] w-[26px] place-items-center rounded-full bg-[#eef6f1] text-[#071a10]">
          <ShieldCheck className="h-[14px] w-[14px]" strokeWidth={2.2} />
        </span>
        <p className="mt-3 text-[17.5px] font-medium leading-[1.2] tracking-[-0.02em]">
          Zero-Knowledge Vault Active
        </p>
        <p className="mt-1.5 text-xs text-[#b9d4c3]">
          {vaultCount} encrypted · {overallScore}% health
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[rgb(238_246_241/0.18)]">
          <motion.div
            className="h-full origin-left rounded-full bg-[#eef6f1]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: overallScore / 100 }}
            transition={{ duration: 0.9, ease: E_OUT, delay: 0.3 }}
          />
        </div>
        <button
          type="button"
          onClick={onLock}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--fy-800)] p-2.5 text-center text-[13.5px] font-semibold text-inherit transition-colors hover:bg-[var(--fy-700)] focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_#eef6f1]"
        >
          <Lock className="h-3.5 w-3.5" />
          Lock Vault Now
        </button>
      </div>
    </motion.aside>
  );
}

const PHONE_IDS: NavView[] = ["overview", "vault", "generator"];
const PHONE_MAIN = ALL_NAV.filter((n) => PHONE_IDS.includes(n.id as NavView));
const PHONE_MORE = NAV_GROUPS.map((g) => ({
  ...g,
  items: g.items.filter((n) => !PHONE_IDS.includes(n.id as NavView)),
})).filter((g) => g.items.length > 0);

function TabBar({
  view,
  onGo,
  vaultCount,
}: {
  view: NavView;
  onGo: (v: NavView | "logout") => void;
  vaultCount: number;
}) {
  const [open, setOpen] = useState(false);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sheetId = useId();
  const moreOn = !PHONE_IDS.includes(view);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        moreRef.current?.focus();
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const wide = () => {
      if (mq.matches) setOpen(false);
    };
    document.addEventListener("keydown", key);
    mq.addEventListener("change", wide);
    return () => {
      document.removeEventListener("keydown", key);
      mq.removeEventListener("change", wide);
    };
  }, [open]);

  const cell = (on: boolean) =>
    `fy-focus-in relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-full text-[11px] font-semibold leading-none transition-colors sm:text-[12px] ${
      on ? "text-[#f2f8f4]" : "text-muted-foreground hover:text-foreground"
    }`;

  const pill = (
    <motion.span
      layoutId="vf-tab-pill"
      className="fy-primary absolute inset-0 rounded-full"
      transition={{ type: "spring", bounce: 0, duration: 0.45 }}
    />
  );

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open ? (
          <motion.button
            key="scrim"
            type="button"
            tabIndex={-1}
            aria-label="Close navigation menu"
            onClick={() => setOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[39] cursor-default bg-[rgb(13_24_17/0.32)] backdrop-blur-[2px]"
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="sheet"
            ref={sheetRef}
            id={sheetId}
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.16 } }}
            transition={{ type: "spring", bounce: 0, duration: 0.45 }}
            className="fixed inset-x-4 bottom-[calc(92px+env(safe-area-inset-bottom))] z-[41] mx-auto max-w-[360px] origin-bottom-right rounded-[22px] bg-card p-2.5 shadow-[var(--fy-pop)]"
          >
            <div className="flex items-center justify-between px-2.5 pb-1 pt-1">
              <p className="text-[15px] font-semibold">Navigation</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="fy-focus grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
            {PHONE_MORE.map((g) => (
              <nav key={g.id} aria-labelledby={`vf-more-${g.id}`} className="mt-1">
                <p
                  id={`vf-more-${g.id}`}
                  className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--fy-faint)]"
                >
                  {g.label}
                </p>
                <ul className="grid gap-0.5">
                  {g.items.map((n) => {
                    const on = n.id === view;
                    const Icon = n.icon;
                    return (
                      <li key={n.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onGo(n.id);
                            setOpen(false);
                          }}
                          className={`fy-focus-in flex h-11 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[14.5px] transition-colors ${
                            on
                              ? "bg-[var(--fy-soft)] font-semibold text-foreground"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          }`}
                        >
                          <Icon
                            className={`h-5 w-5 flex-none ${on ? "text-[var(--fy-mark)]" : ""}`}
                            strokeWidth={1.8}
                          />
                          {n.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid w-full max-w-[360px] grid-cols-4 gap-1 rounded-full bg-card p-1.5 shadow-[0_0_0_1px_var(--border),0_18px_40px_-14px_rgb(19_26_21/0.35)]">
          {PHONE_MAIN.map((n) => {
            const on = n.id === view;
            const Icon = n.icon;
            return (
              <li key={n.id}>
                <button type="button" onClick={() => onGo(n.id)} className={cell(on)}>
                  {on ? pill : null}
                  <span className="relative">
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                    {n.id === "vault" ? (
                      <span className="absolute -right-3.5 -top-1.5 rounded-md bg-[var(--fy-950)] px-1 text-[9.5px] leading-[14px] text-[#f0f7f2] shadow-[0_0_0_2px_var(--card)]">
                        {vaultCount}
                      </span>
                    ) : null}
                  </span>
                  <span className="relative truncate">{n.label === "Password Generator" ? "Generate" : n.label}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              ref={moreRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className={cell(moreOn)}
            >
              {moreOn ? pill : null}
              <Ellipsis className="relative h-5 w-5" strokeWidth={1.8} />
              <span className="relative">More</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function AlertTray({
  alerts,
  dismissed,
  bellRef,
  onClose,
  onMarkAllRead,
  onOpen,
}: {
  alerts: SecurityAlert[];
  dismissed: Set<string>;
  bellRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onMarkAllRead: () => void;
  onOpen: (a: SecurityAlert) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !bellRef.current?.contains(e.target as Node)) {
        onClose();
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        bellRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [onClose, bellRef]);

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-label="Security alerts"
      initial={{ opacity: 0, scale: 0.92, y: -8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: -4, transition: { duration: 0.15 } }}
      transition={{ type: "spring", bounce: 0, duration: 0.45 }}
      className="fixed inset-x-3 top-[76px] z-50 origin-top-right rounded-[20px] bg-card p-4 shadow-[var(--fy-pop)] sm:absolute sm:inset-x-auto sm:right-[-8px] sm:top-[calc(100%+12px)] sm:w-[360px]"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <p className="font-semibold">Security Alerts</p>
        {alerts.length > 0 ? (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="fy-focus rounded-md text-[13px] font-semibold text-[var(--fy-text)] hover:underline hover:underline-offset-[3px]"
          >
            Mark all read
          </button>
        ) : null}
      </div>

      {alerts.length === 0 ? (
        <div className="rounded-[14px] bg-[var(--fy-soft)] p-3.5 text-sm text-[var(--fy-text)]">
          <p className="font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            No security warnings
          </p>
          <p className="mt-1 text-xs opacity-90">
            All saved credentials in your vault pass strength and uniqueness checks.
          </p>
        </div>
      ) : (
        <ul className="grid gap-1.5 max-h-[300px] overflow-y-auto fy-scroll">
          {alerts.map((a, i) => {
            const unread = !dismissed.has(a.id);
            return (
              <motion.li
                key={a.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 + i * 0.04, duration: 0.3, ease: E_OUT }}
              >
                <button
                  type="button"
                  onClick={() => onOpen(a)}
                  className={`fy-focus flex w-full items-start gap-3 rounded-[14px] p-2.5 text-left text-[13px] leading-[1.4] text-muted-foreground transition-colors hover:bg-muted ${
                    unread ? "bg-[var(--fy-soft)]" : ""
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 flex-none place-items-center rounded-full ${
                      a.severity === "high"
                        ? "bg-[var(--fy-rose-bg)] text-[var(--fy-rose)]"
                        : "bg-[var(--fy-amber-bg)] text-[var(--fy-amber)]"
                    }`}
                  >
                    {a.severity === "high" ? (
                      <ShieldAlert className="h-4 w-4" />
                    ) : (
                      <AlertTriangle className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <b className="block truncate font-semibold text-foreground">{a.title}</b>
                    <span className="block text-xs">{a.description}</span>
                    <span className="mt-0.5 block text-[11px] text-[var(--fy-faint)]">
                      Updated {a.ago}
                    </span>
                  </span>
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}
    </motion.div>
  );
}
