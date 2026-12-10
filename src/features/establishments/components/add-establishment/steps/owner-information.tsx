import type { OwnerInformation, RegistrationDraft } from "../../../registration-types";
import type { RegistrationErrors } from "../../../schemas/registration-schema";
import { AddressFields, RegistrationField } from "../registration-fields";
import styles from "../registration.module.css";

export function OwnerInformationStep({
  draft, owner, errors, patch,
}: {
  draft: RegistrationDraft; owner: OwnerInformation | undefined; errors: RegistrationErrors;
  patch: (change: Partial<RegistrationDraft>) => void;
}) {
  const readOnly = draft.ownerMode === "existing";
  const updateOwner = (change: Partial<OwnerInformation>) => patch({ owner: { ...draft.owner, ...change } });

  return (
    <div className={styles.stack}>
      {errors.ownerId && <p className={styles.error} role="alert" data-validation-error tabIndex={-1}>{errors.ownerId}</p>}

      {owner && (
        <>
          <section className={styles.section}>
            <h3>Personal information</h3>
            <div className={styles.grid}>
              <RegistrationField label="First name" required={!readOnly} placeholder={readOnly ? undefined : "e.g. Maria"} value={owner.firstName} maxLength={120} readOnly={readOnly} error={errors.firstName} onChange={(e) => updateOwner({ firstName: e.target.value })} />
              <RegistrationField label="Middle name (optional)" value={owner.middleName} maxLength={120} readOnly={readOnly} onChange={(e) => updateOwner({ middleName: e.target.value })} />
              <RegistrationField label="Last name" required={!readOnly} placeholder={readOnly ? undefined : "e.g. Santos"} value={owner.lastName} maxLength={120} readOnly={readOnly} error={errors.lastName} onChange={(e) => updateOwner({ lastName: e.target.value })} />
              <RegistrationField label="Suffix (optional)" value={owner.suffix} maxLength={30} readOnly={readOnly} onChange={(e) => updateOwner({ suffix: e.target.value })} />
              <RegistrationField label="Owner contact number" required={!readOnly} placeholder={readOnly ? undefined : "09XX XXX XXXX"} type="tel" value={owner.phone} maxLength={30} readOnly={readOnly} error={errors.ownerPhone} onChange={(e) => updateOwner({ phone: e.target.value })} />
              <RegistrationField label="Owner email address" required={!readOnly} placeholder={readOnly ? undefined : "name@example.com"} type="email" value={owner.email} maxLength={254} readOnly={readOnly} error={errors.ownerEmail} onChange={(e) => updateOwner({ email: e.target.value })} />
            </div>
          </section>
          <section className={styles.section}>
            <h3>Residential address</h3>
            <AddressFields value={owner.address} errors={errors} prefix="ownerAddress" readOnly={readOnly}
              onChange={(address) => updateOwner({ address })} />
          </section>
        </>
      )}
    </div>
  );
}
