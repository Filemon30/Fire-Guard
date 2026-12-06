"use client";

import Link from "next/link";
import {
  Activity,
  Building2,
  ChevronLeft,
  ClipboardList,
  FileBarChart2,
  Flame,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Radio,
  ScrollText,
  Settings,
  ShieldCheck,
  Siren,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import type { DashboardModule } from "@/types/dashboard";
import { MODULE_LABELS } from "@/lib/dashboard-navigation";
import { Logo } from "@/components/landing/brand";
import styles from "./dashboard.module.css";

type IconType = typeof LayoutDashboard;

interface NavItem {
  module: DashboardModule;
  label: string;
  shortLabel: string;
  icon: IconType;
  countKey?: DashboardModule;
}

const groups: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Operations",
    items: [
      {
        module: "dashboard",
        label: MODULE_LABELS.dashboard,
        shortLabel: "Dashboard",
        icon: LayoutDashboard,
        countKey: "dashboard",
      },
      {
        module: "live-monitoring",
        label: MODULE_LABELS["live-monitoring"],
        shortLabel: "Live monitoring",
        icon: MapPinned,
        countKey: "live-monitoring",
      },
      {
        module: "dispatch",
        label: MODULE_LABELS.dispatch,
        shortLabel: "Dispatch",
        icon: Siren,
        countKey: "dispatch",
      },
      {
        module: "establishments",
        label: MODULE_LABELS.establishments,
        shortLabel: "Establishments",
        icon: Building2,
      },
      {
        module: "control-panels",
        label: MODULE_LABELS["control-panels"],
        shortLabel: "Control panels",
        icon: Radio,
        countKey: "control-panels",
      },
    ],
  },
  {
    label: "Response",
    items: [
      {
        module: "responders",
        label: MODULE_LABELS.responders,
        shortLabel: "Responders",
        icon: UsersRound,
        countKey: "responders",
      },
      {
        module: "incidents",
        label: MODULE_LABELS.incidents,
        shortLabel: "Incidents",
        icon: Flame,
        countKey: "incidents",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        module: "reports",
        label: MODULE_LABELS.reports,
        shortLabel: "Reports",
        icon: FileBarChart2,
      },
      {
        module: "audit-logs",
        label: MODULE_LABELS["audit-logs"],
        shortLabel: "Audit logs",
        icon: ScrollText,
      },
      {
        module: "settings",
        label: MODULE_LABELS.settings,
        shortLabel: "Settings",
        icon: Settings,
      },
    ],
  },
];

export function DashboardSidebar({
  activeModule,
  collapsed,
  mobileOpen,
  counts,
  profile,
  onNavigate,
  onCloseMobile,
  onLogout,
}: {
  activeModule: DashboardModule;
  collapsed: boolean;
  mobileOpen: boolean;
  counts: Partial<Record<DashboardModule, number>>;
  profile: { name: string; role: string };
  onNavigate: (module: DashboardModule) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}) {
  const initials = profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <aside
      className={[styles.sidebar, collapsed ? styles.sidebarCollapsed : ""]
        .filter(Boolean)
        .join(" ")}
      data-mobile-open={mobileOpen}
      aria-label="Administrator navigation"
    >
      <div className={styles.sidebarBrand}>
        <Link href="/" className={styles.brandLink} aria-label="Fire Guard home">
          <Logo size={27} />
          <span className={styles.brandCopy}>
            Fire <b>Guard</b>
            <small>Emergency console</small>
          </span>
        </Link>
        <button
          type="button"
          className={styles.mobileClose}
          onClick={onCloseMobile}
          aria-label="Close navigation"
        >
          <X size={16} />
        </button>
      </div>

      <nav className={styles.sidebarNav}>
        {groups.map((group) => (
          <div className={styles.navGroup} key={group.label}>
            <span className={styles.navGroupLabel}>{group.label}</span>
            {group.items.map((item) => {
              const Icon = item.icon;
              const count = item.countKey ? counts[item.countKey] ?? 0 : 0;
              return (
                <button
                  key={item.module}
                  type="button"
                  className={styles.navItem}
                  data-active={activeModule === item.module}
                  aria-current={activeModule === item.module ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  onClick={() => {
                    onNavigate(item.module);
                    onCloseMobile();
                  }}
                >
                  <span className={styles.navIcon}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className={styles.navLabel}>{item.label}</span>
                  {count > 0 ? (
                    <span className={styles.navCount} aria-label={`${count} pending`}>
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                  {collapsed ? (
                    <span className={styles.navTooltip} role="tooltip">
                      {item.label}
                      {count > 0 ? ` · ${count}` : ""}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.sidebarMode}>
          <span className={styles.modeDot} />
          <span>Simulation data</span>
        </div>
        <button
          type="button"
          className={styles.profileMini}
          onClick={() => {
            onNavigate("profile");
            onCloseMobile();
          }}
        >
          <span className={styles.avatar}>{initials}</span>
          <span className={styles.profileMiniCopy}>
            <strong>{profile.name}</strong>
            <small>{profile.role}</small>
          </span>
          {collapsed ? (
            <span className={styles.navTooltip} role="tooltip">
              My profile
            </span>
          ) : (
            <ChevronLeft size={13} className={styles.profileChevron} />
          )}
        </button>
        <button type="button" className={styles.logoutItem} onClick={onLogout} title={collapsed ? "Logout" : undefined}>
          <span className={styles.navIcon}>
            <LogOut size={15} aria-hidden="true" />
          </span>
          <span className={styles.navLabel}>Logout</span>
          {collapsed ? (
            <span className={styles.navTooltip} role="tooltip">
              Logout
            </span>
          ) : null}
        </button>
        <div className={styles.sidebarFootNote}>
          <ShieldCheck size={12} aria-hidden="true" />
          <span>No physical alarm control</span>
        </div>
      </div>
    </aside>
  );
}

export const sidebarIcons = {
  activity: Activity,
  clipboard: ClipboardList,
  user: UserRound,
};
