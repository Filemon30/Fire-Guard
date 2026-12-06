"use client";

import { useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  CircleUserRound,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import type { DashboardModule, DashboardState } from "@/types/dashboard";
import { MODULE_LABELS } from "@/lib/dashboard-navigation";
import { formatPhtClock, phtParts } from "@/lib/dashboard-utils";
import { useClickOutside } from "@/hooks/use-click-outside";
import { useNow } from "@/hooks/use-now";
import styles from "./dashboard.module.css";

export function DashboardHeader({
  activeModule,
  collapsed,
  state,
  unreadNotifications,
  onToggleSidebar,
  onNavigate,
  onOpenNotifications,
  onLogout,
}: {
  activeModule: DashboardModule;
  collapsed: boolean;
  state: DashboardState;
  unreadNotifications: number;
  onToggleSidebar: () => void;
  onNavigate: (module: DashboardModule) => void;
  onOpenNotifications: () => void;
  onLogout: () => void;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const now = useNow(1000);
  const clock = formatPhtClock(now);

  useClickOutside(profileRef, () => setProfileOpen(false), profileOpen);

  const initials = state.profile.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <header className={styles.header}>
      <div className={styles.headerLeft}>
        <button
          type="button"
          className={styles.headerIconButton}
          onClick={onToggleSidebar}
          aria-label="Toggle navigation sidebar"
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
        <h1 className={styles.headerTitle}>{MODULE_LABELS[activeModule]}</h1>
      </div>

      <div className={styles.headerActions}>
        <div className={styles.clock} aria-label="Philippine Standard Time">
          <strong>{clock.time}</strong>
          <span>{clock.date} · PHT</span>
        </div>

        <button
          type="button"
          className={styles.headerIconButton}
          onClick={onOpenNotifications}
          aria-label={`Notifications, ${unreadNotifications} unread`}
        >
          <Bell size={17} />
          {unreadNotifications > 0 ? (
            <span className={styles.headerBadge}>
              {unreadNotifications > 9 ? "9+" : unreadNotifications}
            </span>
          ) : null}
        </button>

        <div className={styles.menuWrap} ref={profileRef}>
          <button
            type="button"
            className={styles.profileButton}
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
            aria-label="Open profile menu"
          >
            <span className={styles.avatar}>{initials}</span>
            <span className={styles.profileButtonCopy}>
              <strong>{state.profile.name}</strong>
              <small>Administrator</small>
            </span>
            <ChevronDown size={11} />
          </button>
          {profileOpen ? (
            <div className={styles.dropdown} role="menu" aria-label="Profile menu">
              <div className={styles.profileDropdownHead}>
                <span className={styles.avatarLarge}>{initials}</span>
                <div>
                  <strong>{state.profile.name}</strong>
                  <span>{state.profile.role}</span>
                  <small>{state.profile.badgeNumber}</small>
                </div>
              </div>
              <button
                type="button"
                role="menuitem"
                className={styles.dropdownItem}
                onClick={() => {
                  onNavigate("profile");
                  setProfileOpen(false);
                }}
              >
                <CircleUserRound size={14} />
                <span>My profile</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className={styles.dropdownItem}
                onClick={() => {
                  onNavigate("settings");
                  setProfileOpen(false);
                }}
              >
                <Settings size={14} />
                <span>Console settings</span>
              </button>
              <div className={styles.dropdownDivider} />
              <button
                type="button"
                role="menuitem"
                className={styles.dropdownItem}
                onClick={() => {
                  onLogout();
                  setProfileOpen(false);
                }}
              >
                <WifiOff size={14} />
                <span>Sign out</span>
              </button>
              <div className={styles.dropdownFooter}>
                <ShieldCheck size={12} />
                <span>Shift A · {phtParts(now).year}</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
