import { useCallback, useRef, useState } from "react";
import { ChevronDown, CircleUserRound, Settings, ShieldCheck, WifiOff } from "lucide-react";
import type { DashboardModule } from "@/config/admin-navigation";
import type { AdminProfile } from "@/features/profile/types";
import { useClickOutside } from "@/hooks/use-click-outside";
import { getInitials } from "@/utils/initials";
import { phtParts } from "@/utils/admin-format";
import styles from "@/styles/admin.module.css";

export function UserDropdown({
  profile,
  now,
  onNavigate,
  onLogout,
}: {
  profile: AdminProfile;
  now: Date;
  onNavigate: (module: DashboardModule) => void;
  onLogout: () => void;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const closeProfile = useCallback(() => setProfileOpen(false), []);
  useClickOutside(profileRef, closeProfile, profileOpen);
  const initials = getInitials(profile.name);

  return (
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
          <strong>{profile.name}</strong>
          <small>Administrator</small>
        </span>
        <ChevronDown size={11} />
      </button>
      {profileOpen ? (
        <div className={styles.dropdown} role="menu" aria-label="Profile menu">
          <div className={styles.profileDropdownHead}>
            <span className={styles.avatarLarge}>{initials}</span>
            <div>
              <strong>{profile.name}</strong>
              <span>{profile.role}</span>
              <small>{profile.badgeNumber}</small>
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
  );
}
