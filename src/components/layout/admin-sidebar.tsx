import { SidebarNavigation } from "./sidebar-navigation";
import { getInitials } from "@/utils/initials";
import Link from "next/link";
import { ChevronLeft, LogOut, ShieldCheck, X } from "lucide-react";
import type { DashboardModule } from "@/config/admin-navigation";
import { Logo } from "@/components/shared/brand";
import styles from "@/styles/admin.module.css";

export function AdminSidebar({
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
  const initials = getInitials(profile.name);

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

      <SidebarNavigation
        activeModule={activeModule}
        collapsed={collapsed}
        counts={counts}
        onNavigate={onNavigate}
      />

      <div className={styles.sidebarFooter}>
        <div className={styles.sidebarMode}>
          <span className={styles.modeDot} />
          <span>Simulation data</span>
        </div>
        <button
          type="button"
          className={styles.profileMini}
          aria-current={activeModule === "profile" ? "page" : undefined}
          onClick={() => onNavigate("profile")}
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
