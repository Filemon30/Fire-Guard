import { ChevronDown, FileImage, Info, Layers3, Pencil } from "lucide-react";
import type {
  OwnerInformation,
  RegistryAddress,
  RegistrationDraft,
} from "../../../registration-types";
import { registrationStep } from "../../../registration-options";
import { fullOwnerName, ownerAccountUsername } from "../../../schemas/registration-schema";
import { LocationMap } from "../../location/location-picker";
import { ReviewValues } from "../registration-fields";
import styles from "../registration.module.css";
import admin from "@/styles/admin.module.css";

function formatAddress(address: RegistryAddress) {
  return [address.street, address.barangay, address.city, address.province]
    .filter(Boolean)
    .join(", ");
}

function layoutLabel(draft: RegistrationDraft) {
  if (!draft.floors.length) return "Not Configured";
  const complete = draft.floors.every(
    (floor) =>
      floor.number.trim() &&
      floor.name.trim() &&
      floor.rooms.every((room) => room.name.trim() && room.number.trim()),
  );
  return complete ? "Configured" : "Incomplete";
}

export function ConfirmationStep({
  draft,
  owner,
  ownerLocked,
  mode,
  confirmationError,
  onEdit,
  onConfirm,
}: {
  draft: RegistrationDraft;
  owner: OwnerInformation | undefined;
  ownerLocked: boolean;
  mode: "owner" | "establishment" | "edit";
  confirmationError?: string;
  onEdit: (step: number) => void;
  onConfirm: (confirmed: boolean) => void;
}) {
  const edit = (step: number, label: string) => (
    <button type="button" className={admin.btnSmall} aria-label={`Edit ${label}`} onClick={() => onEdit(step)}>
      <Pencil size={12} /> Edit
    </button>
  );
  const totalRooms = draft.floors.reduce((sum, floor) => sum + floor.rooms.length, 0);
  const totalPlans = draft.floors.filter((floor) => floor.plan).length;
  const details =
    mode === "edit"
      ? "establishment details, layout, and geographical coordinates"
      : mode === "establishment"
        ? "selected owner, establishment details, layout, and geographical coordinates"
        : "owner information, establishment details, layout, geographical coordinates, and account username";
  return (
    <div className={styles.reviewGrid}>
      {owner && mode !== "edit" && (
        <section className={styles.reviewCard}>
          <div className={styles.sectionTitle}>
            <h3>{mode === "establishment" ? "Establishment owner" : "Owner information"}</h3>
            {mode === "owner" && edit(registrationStep.owner, "owner information")}
          </div>
          <ReviewValues
            items={[
              ["Full name", fullOwnerName(owner)],
              ["Contact number", owner.phone],
              ["Email address", owner.email],
              ["Residential address", formatAddress(owner.address)],
            ]}
          />
          {ownerLocked && (
            <p className={styles.help}>
              This establishment is linked to an existing owner record.
            </p>
          )}
        </section>
      )}
      <section className={styles.reviewCard}>
        <div className={styles.sectionTitle}>
          <h3>Establishment information</h3>
          {edit(registrationStep.establishment, "establishment information")}
        </div>
        <ReviewValues
          items={[
            ["Establishment name", draft.name],
            ["Establishment type", draft.category === "Other" ? draft.customCategory : draft.category],
            ["Business classification", draft.classification],
            ["Contact number", draft.phone],
            ["Email address", draft.email],
            ["Description", draft.description, true],
          ]}
        />
      </section>
      <section className={styles.reviewCard}>
        <div className={styles.sectionTitle}>
          <h3>Establishment layout</h3>
          {edit(registrationStep.layout, "establishment layout")}
        </div>
        <ReviewValues
          items={[
            ["Layout status", layoutLabel(draft)],
            ["Total floors", String(draft.floors.length)],
            ["Total rooms or areas", String(totalRooms)],
            ["Uploaded floor plans", String(totalPlans)],
          ]}
        />
        {draft.floors.length ? (
          draft.floors.map((floor) => (
            <details className={`${styles.details} ${styles.accordion}`} key={floor.id}>
              <summary>
                <Layers3 size={16} className={styles.accordionIcon} aria-hidden="true" />
                <span className={styles.accordionTitle}>
                  {floor.number && `${floor.number} · `}{floor.name}
                  <small>{floor.rooms.length} rooms or areas</small>
                </span>
                <ChevronDown size={15} className={styles.chevron} aria-hidden="true" />
              </summary>
              <div className={styles.expandBody}>
                {floor.description && <p className={styles.help}>{floor.description}</p>}
                {floor.rooms.length > 0 && (
                  <ul>
                    {floor.rooms.map((room) => (
                      <li key={room.id}>
                        {room.number} · {room.name}
                        {room.type ? ` (${room.type})` : ""}
                      </li>
                    ))}
                  </ul>
                )}
                {floor.plan ? (
                  <span className={`${styles.help} ${styles.row}`}>
                    <FileImage size={14} /> {floor.plan.name}
                  </span>
                ) : (
                  <p className={styles.help}>No floor plan attached.</p>
                )}
              </div>
            </details>
          ))
        ) : (
          <p className={styles.notice}>
            No layout has been entered. The establishment will be registered with a
            Not Configured layout.
          </p>
        )}
      </section>
      <section className={styles.reviewCard}>
        <div className={styles.sectionTitle}>
          <h3>Establishment location</h3>
          {edit(registrationStep.location, "establishment location")}
        </div>
        <ReviewValues
          items={[
            ["Full address", draft.address.complete || formatAddress(draft.address), true],
            ["Latitude", draft.location?.latitude.toFixed(6) ?? ""],
            ["Longitude", draft.location?.longitude.toFixed(6) ?? ""],
          ]}
        />
        {draft.location && <LocationMap value={draft.location} />}
      </section>
      {mode === "owner" && (
        <section className={styles.reviewCard}>
          <div className={styles.sectionTitle}>
            <h3>Account information</h3>
            {edit(registrationStep.account, "account information")}
          </div>
          <ReviewValues items={[["Username", ownerAccountUsername(draft)]]} />
          <p className={styles.help}>
            Passwords are validated and then discarded. They are never stored in the
            mock registry or displayed in this review.
          </p>
        </section>
      )}
      <section className={`${styles.reviewCard} ${styles.full}`}>
        <p className={styles.notice}>
          <Info size={14} aria-hidden="true" /> Registration in this system creates
          a local simulation record only. It is not an official BFP certification
          or fire safety compliance finding.
        </p>
      </section>
      <label className={`${styles.check} ${styles.full}`}>
        <input type="checkbox" checked={draft.confirmed} aria-invalid={confirmationError ? true : undefined}
          onChange={(event) => onConfirm(event.target.checked)} />
        I confirm that the {details} are accurate and have been reviewed.
      </label>
      {confirmationError && (
        <p className={`${styles.error} ${styles.full}`} role="alert" data-validation-error tabIndex={-1}>
          {confirmationError}
        </p>
      )}
    </div>
  );
}
