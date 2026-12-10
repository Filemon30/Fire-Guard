import {
  Building2,
  FileBarChart2,
  Flame,
  LayoutDashboard,
  MapPinned,
  Radio,
  ScrollText,
  Settings,
  Siren,
} from "lucide-react";
import { type DashboardModule, MODULE_LABELS } from "@/config/admin-navigation";

import styles from "@/styles/admin.module.css";

type IconType = typeof LayoutDashboard;

interface NavItem {
  module: DashboardModule;
  label: string;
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
        icon: LayoutDashboard,
        countKey: "dashboard",
      },
      {
        module: "live-monitoring",
        label: MODULE_LABELS["live-monitoring"],
        icon: MapPinned,
        countKey: "live-monitoring",
      },
      {
        module: "dispatch",
        label: MODULE_LABELS.dispatch,
        icon: Siren,
        countKey: "dispatch",
      },
      {
        module: "establishments",
        label: MODULE_LABELS.establishments,
        icon: Building2,
      },
      {
        module: "control-panels",
        label: MODULE_LABELS["control-panels"],
        icon: Radio,
        countKey: "control-panels",
      },
    ],
  },
  {
    label: "Response",
    items: [
      {
        module: "incidents",
        label: MODULE_LABELS.incidents,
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
        icon: FileBarChart2,
      },
      {
        module: "audit-logs",
        label: MODULE_LABELS["audit-logs"],
        icon: ScrollText,
      },
      {
        module: "settings",
        label: MODULE_LABELS.settings,
        icon: Settings,
      },
    ],
  },
];

export function SidebarNavigation({
  activeModule,
  collapsed,
  counts,
  onNavigate,
}: {
  activeModule: DashboardModule;
  collapsed: boolean;
  counts: Partial<Record<DashboardModule, number>>;
  onNavigate: (module: DashboardModule) => void;
}) {
  return (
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
                onClick={() => onNavigate(item.module)}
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
  );
}
