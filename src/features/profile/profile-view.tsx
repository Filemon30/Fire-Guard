"use client";

import { getInitials } from "@/utils/initials";
import { useAdminConsole } from "@/providers/admin-context";
import {
  BadgeCheck,
  Building2,
  Clock3,
  Mail,
  Phone,
  ShieldCheck,
  Siren,
  UserRound,
  UsersRound,
} from "lucide-react";
import { formatPhtDateTime, formatRelativeTime } from "@/utils/admin-format";
import { isFireResponderTeamLeader } from "@/features/fire-responders/services/permissions";
import { PageHeading, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import { ProfileForm } from "./components/profile-form";

export function ProfileView() {
  const { state, activeIncidents, responderOverview: overview, actions: { onUpdateProfile }, openLogout: onLogout } = useAdminConsole();
  const { profile } = state;
  const unread = state.notifications.filter((notification) => !notification.read).length;

  return (
    <div className={styles.viewStack}>
      <PageHeading
        eyebrow="Administrator profile"
        title="Account and duty information"
        description="Profile details used across the monitoring console. Changes apply immediately in this browser and are never sent to a server."
        actions={
          <>
            <StatusBadge tone="info" dot={false}>
              <BadgeCheck size={12} /> Local profile
            </StatusBadge>
            <button type="button" className={styles.btnSecondary} onClick={onLogout}>
              Sign out
            </button>
          </>
        }
      />

      <div className={styles.profileBanner}>
        <span className={styles.profileBannerAvatar}>{getInitials(profile.name)}</span>
        <div className={styles.profileBannerCopy}>
          <span className={styles.pageEyebrow}>Administrator on duty</span>
          <h2>{profile.name}</h2>
          <p>
            {profile.role} · {profile.station}
          </p>
          <div className={styles.profileBannerTags}>
            <span>
              <BadgeCheck size={12} /> {profile.badgeNumber}
            </span>
            <span>
              <Clock3 size={12} /> {profile.shift}
            </span>
            <span>
              <ShieldCheck size={12} /> Simulation access
            </span>
          </div>
        </div>
        <div className={styles.profileBannerMetrics}>
          <div>
            <span>Active incidents</span>
            <strong>{activeIncidents.length}</strong>
          </div>
          <div>
            <span>Unread notifications</span>
            <strong>{unread}</strong>
          </div>
          <div>
            <span>Responders on duty</span>
            <strong>{overview.onDuty}</strong>
          </div>
        </div>
      </div>

      <div className={styles.overviewSplit}>
        <ProfileForm profile={profile} onUpdateProfile={onUpdateProfile} />

        <div className={styles.profileSide}>
          <SectionCard
            title="Duty summary"
            subtitle="Current console context for this profile."
            eyebrow="Operations"
          >
            <div className={styles.profileDutyList}>
              <div>
                <span>
                  <Building2 size={12} /> Station
                </span>
                <strong>{profile.station}</strong>
              </div>
              <div>
                <span>
                  <Siren size={12} /> Active incidents
                </span>
                <strong>{activeIncidents.length} open records</strong>
              </div>
              <div>
                <span>
                  <UsersRound size={12} /> Responder readiness
                </span>
                <strong>
                  {overview.available} available of {overview.total} personnel
                </strong>
              </div>
              <div>
                <span>
                  <Clock3 size={12} /> Session started
                </span>
                <strong>{formatPhtDateTime(state.initializedAt)}</strong>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Contact card"
            subtitle="How this profile appears in local duty records."
            eyebrow="Directory"
          >
            <div className={styles.contactCard}>
              <span className={styles.contactRow}>
                <Mail size={13} /> <span>{profile.email}</span>
              </span>
              <span className={styles.contactRow}>
                <Phone size={13} /> <span>{profile.phone}</span>
              </span>
              <span className={styles.contactRow}>
                <UserRound size={13} /> <span>{profile.role}</span>
              </span>
              <span className={styles.contactRow}>
                <BadgeCheck size={13} /> <span>{profile.badgeNumber}</span>
              </span>
            </div>
          </SectionCard>
        </div>
      </div>

      <div className={styles.overviewSplit}>
        <SectionCard
          title="Access scope"
          subtitle="Simulated permissions for this administrator profile."
          eyebrow="Role"
        >
          <div className={styles.boundaryList}>
            <span>
              <ShieldCheck size={12} /> Review incidents, device health, and analytics
            </span>
            <span>
              <ShieldCheck size={12} /> Acknowledge, verify, and assign responders to
              simulated incidents
            </span>
            <span>
              <ShieldCheck size={12} />{" "}
              {isFireResponderTeamLeader(profile.role)
                ? "Update field stages (responding, on scene, controlled) and request backup"
                : "Field stage updates and backup requests require the Fire Responder Team Leader duty role"}
            </span>
            <span>
              <ShieldCheck size={12} /> Change local notification, display, and map
              preferences
            </span>
            <span>
              <ShieldCheck size={12} /> Reset local simulation records
            </span>
          </div>
          <p className={styles.inlineNotice}>
            <ShieldCheck size={12} />
            No physical alarm, sprinkler, or external dispatch capability is granted by
            this profile.
          </p>
        </SectionCard>

        <SectionCard
          title="Session notice"
          subtitle="This is a frontend-only demonstration account."
          eyebrow="Important"
        >
          <div className={styles.guidanceBlock}>
            <p>
              The profile is seeded mock identity data. Editing it changes only local
              display values and does not create an account, authenticate a user, or
              contact Fire Guard services.
            </p>
            <p>
              Signing out returns to the sign-in screen. Dashboard simulation records
              remain in browser storage for the next local session.
            </p>
            <div className={styles.disclaimerInline}>
              <Clock3 size={13} />
              <span>
                Profile last edited {formatRelativeTime(state.initializedAt)} · local-only
                persistence
              </span>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className={styles.infoStrip}>
        <ShieldCheck size={14} />
        <span>
          Profile fields are for interface demonstration only. Do not enter real
          credentials, private contact details, or sensitive operational information.
        </span>
        <span className={styles.infoStripMeta}>
          <BadgeCheck size={12} /> {profile.badgeNumber}
        </span>
      </div>
    </div>
  );
}
