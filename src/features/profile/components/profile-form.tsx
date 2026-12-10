import { useState } from "react";
import { PencilLine, Save, Undo2 } from "lucide-react";
import type { AdminProfile } from "@/features/profile/types";
import { SectionCard } from "@/components/ui/admin-ui";
import styles from "@/styles/admin.module.css";

import { validateProfile } from "../validation/profile";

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

export function ProfileForm({
  profile,
  onUpdateProfile,
}: {
  profile: AdminProfile;
  onUpdateProfile: (profile: Partial<AdminProfile>) => void;
}) {
  const [draft, setDraft] = useState<AdminProfile>(() => ({ ...profile }));
  const { nameValid, emailValid, phoneValid } = validateProfile(draft);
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
  );
}
