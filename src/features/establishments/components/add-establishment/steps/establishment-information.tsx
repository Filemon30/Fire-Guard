import { BUSINESS_CLASSIFICATIONS, ESTABLISHMENT_CATEGORIES } from "../../../registration-options";
import type { RegistrationDraft } from "../../../registration-types";
import type { RegistrationErrors } from "../../../schemas/registration-schema";
import type { RegistrationPatch } from "../../../hooks/use-establishment-registration";
import { RegistrationField, RegistrationSelect } from "../registration-fields";
import styles from "../registration.module.css";

export function EstablishmentInformationStep({ draft, errors, patch }: {
  draft: RegistrationDraft; errors: RegistrationErrors; patch: RegistrationPatch;
}) {
  const options = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
  return (
    <div className={styles.stack}>
      <section className={styles.section}>
        <h3>General information</h3>
        <div className={styles.grid}>
          <RegistrationField label="Establishment name" wide required value={draft.name} maxLength={120} error={errors.name} onChange={(e) => patch({ name: e.target.value })} />
          <RegistrationSelect label="Establishment type" required value={draft.category} options={options(ESTABLISHMENT_CATEGORIES)}
            error={errors.category} onChange={(category) => patch({ category })} />
          {draft.category === "Other" && <RegistrationField label="Custom establishment type" required value={draft.customCategory} maxLength={120}
            error={errors.customCategory} onChange={(e) => patch({ customCategory: e.target.value })} />}
          <RegistrationSelect label="Business classification" required value={draft.classification} options={options(BUSINESS_CLASSIFICATIONS)}
            error={errors.classification} onChange={(classification) => patch({ classification })} />
          <RegistrationField label="Establishment contact number" required type="tel" value={draft.phone} error={errors.phone} maxLength={30} onChange={(e) => patch({ phone: e.target.value })} />
          <RegistrationField label="Establishment email (optional)" type="email" value={draft.email} error={errors.email} maxLength={254} onChange={(e) => patch({ email: e.target.value })} />
          <RegistrationField label="Establishment description (optional)" wide value={draft.description} maxLength={500}
            error={errors.description} onChange={(e) => patch({ description: e.target.value })} />
        </div>
      </section>
    </div>
  );
}
