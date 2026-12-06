"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Building2,
  Clock3,
  Mail,
  PencilLine,
  Phone,
  Save,
  ShieldCheck,
  Siren,
  Undo2,
  UserRound,
  UsersRound,
} from "lucide-react";
import type { AdminProfile, DashboardState } from "@/types/dashboard";
import { formatPhtDateTime, formatRelativeTime } from "@/lib/dashboard-utils";
import { isFireResponderTeamLeader } from "@/lib/permissions";
import {
  getActiveIncidents,
  getResponderOverview,
} from "@/services/dashboard.service";
import type { DashboardActions } from "./actions";
import { PageHeading, SectionCard, StatusBadge } from "./dashboard-ui";
import styles from "./dashboard.module.css";

const PROFILE_FIELDS: Array<{
  key: keyof AdminProfile;
  label: string;
  placeholder: string;
  wide?: boolean;
  hint?: string;
}> = [
  {
    key: "name",
    label: "Full name",
    placeholder: "Administrator name",
    hint: "Displayed in the sidebar and header profile menu.",
  },
  {
    key: "role",
    label: "Duty role",
    placeholder: "Fire operations administrator",
    hint: "Set this to “Fire Responder Team Leader” to unlock field status updates and backup requests.",
  },
  {
    key: "email",
    label: "Email address",
    placeholder: "name@fireguard.local",
    hint: "Local demonstration address only.",
  },
  {
    key: "phone",
    label: "Contact number",
    placeholder: "0917 000 0000",
  },
  {
    key: "badgeNumber",
    label: "Badge number",
    placeholder: "BFP-VC-000",
  },
  {
    key: "shift",
    label: "Duty shift",
    placeholder: "Shift A · 08:00–20:00 PHT",
  },
  {
    key: "station",
    label: "Station",
    placeholder: "BFP Valencia City Fire Station",
    wide: true,
  },
];

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function ProfileView({
  state,
  onUpdateProfile,
  onLogout,
}: {
  state: DashboardState;
  onUpdateProfile: DashboardActions["onUpdateProfile"];
  onLogout: () => void;
}) {
  const { profile } = state;
  const [draft, setDraft] = useState<AdminProfile>(() => ({ ...profile }));
  const activeIncidents = getActiveIncidents(state);
  const overview = getResponderOverview(state);
  const unread = state.notifications.filter((notification) => !notification.read).length;

  const nameValid = draft.name.trim().length >= 3;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim());
  const phoneValid = draft.phone.replace(/\D/g, "").length >= 10;
  const formValid = nameValid && emailValid && phoneValid;
  const dirty = (Object.keys(draft) as Array<keyof AdminProfile>).some(
    (key) => draft[key] !== profile[key],
  );

  function resetDraft() {
    setDraft({ ...profile });
  }

  function save() {
    if (!formValid || !dirty) return;
    const next: AdminProfile = {
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      badgeNumber: draft.badgeNumber.trim(),
      shift: draft.shift.trim(),
      station: draft.station.trim(),
    };
    onUpdateProfile(next);
    setDraft(next);
  }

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
        <span className={styles.profileBannerAvatar}>{initials(profile.name)}</span>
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
        <SectionCard
          title="Profile details"
          subtitle="Edit the identity shown in the header, sidebar, and duty records."
          eyebrow="Account"
          action={
            <span className={styles.cardCounter}>
              <PencilLine size={12} /> {dirty ? "Unsaved changes" : "Saved"}
            </span>
          }
        >
          <form
            className={styles.profileForm}
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <div className={styles.formGrid}>
              {PROFILE_FIELDS.map((field) => (
                <label
                  className={field.wide ? styles.formFieldWide : styles.formField}
                  key={field.key}
                >
                  <span>{field.label}</span>
                  <input
                    value={draft[field.key]}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    aria-invalid={
                      field.key === "name" && !nameValid
                        ? true
                        : field.key === "email" && !emailValid
                          ? true
                          : field.key === "phone" && !phoneValid
                            ? true
                            : undefined
                    }
                  />
                  {field.hint ? <small>{field.hint}</small> : null}
                </label>
              ))}
            </div>

            {!nameValid || !emailValid || !phoneValid ? (
              <p className={styles.formError} role="alert">
                Enter a name of at least 3 characters, a valid email address, and a
                contact number with at least 10 digits.
              </p>
            ) : null}

            <div className={styles.profileFormActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={resetDraft}
                disabled={!dirty}
              >
                <Undo2 size={13} /> Discard changes
              </button>
              <button
                type="submit"
                className={styles.btnPrimary}
                disabled={!formValid || !dirty}
              >
                <Save size={13} /> Save profile
              </button>
            </div>
          </form>
        </SectionCard>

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
