import { useId, useState, type ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import type { RegistryAddress } from "../../registration-types";
import { addressFields, type RegistrationErrors } from "../../schemas/registration-schema";
import { barangaysFor, municipalitiesFor, provinces, resolveAddressSelection } from "../../utils/philippine-address";
import styles from "./registration.module.css";

export function RegistrationField({
  label, error, wide, required, ...input
}: ComponentProps<"input"> & { label: string; error?: string; wide?: boolean }) {
  const id = useId();
  return (
    <label className={`${styles.field} ${wide ? styles.full : ""}`}>
      <span>{label}{required && <span aria-hidden="true" className={styles.required}>*</span>}</span>
      <input {...input} required={required} className={styles.input} aria-invalid={error ? true : undefined} aria-describedby={error ? id : undefined} />
      {error && <span className={styles.error} id={id}>{error}</span>}
    </label>
  );
}

export interface SelectOption { value: string; label: string; search?: string }

export function RegistrationSelect({
  label, value, options, onChange, searchable = false, compactSearch = false, required, disabled, error, placeholder = "Select an option",
}: {
  label: string; value: string; options: SelectOption[]; onChange: (value: string) => void;
  searchable?: boolean; compactSearch?: boolean; required?: boolean; disabled?: boolean; error?: string; placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const id = useId();
  const hintId = `${id}-message`;
  const term = query.trim().toLowerCase();
  const filtered = options.filter((option) =>
    option.value === value || `${option.label} ${option.search ?? ""}`.toLowerCase().includes(term),
  );
  const searchField = (
    <input type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`}
      value={query} onChange={(event) => setQuery(event.target.value)} />
  );
  return (
    <div className={styles.searchSelect}>
      <label htmlFor={id} className={styles.field}><span>{label}{required && <span aria-hidden="true" className={styles.required}>*</span>}</span></label>
      {searchable && !compactSearch && searchField}
      <select id={id} value={value} required={required} disabled={disabled} onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined} aria-describedby={error ? hintId : undefined}>
        <option value="">{placeholder}</option>
        {filtered.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {searchable && compactSearch && (
        <details className={styles.searchFilter}><summary>Filter options</summary>{searchField}</details>
      )}
      {error && <span id={hintId} className={styles.error}>{error}</span>}
      {term && filtered.length === 0 && <span className={styles.help}>No matching options.</span>}
    </div>
  );
}

export function RegistrationChoice({ group, label, description, icon: Icon, checked, onChange }: {
  group: string; label: string; description: string; icon: LucideIcon; checked: boolean; onChange: () => void;
}) {
  const id = useId();
  return (
    <label className={styles.choice}>
      <span className={styles.choiceIcon}><Icon size={17} aria-hidden="true" /></span>
      <span className={styles.choiceText}><strong>{label}</strong><small id={id}>{description}</small></span>
      <input type="radio" name={group} aria-label={label} aria-describedby={id} checked={checked} onChange={onChange} />
    </label>
  );
}

function locationOptions(options: string[], value: string): SelectOption[] {
  const available = options.map((name) => ({ value: name, label: name }));
  // Records created before the dropdowns may have a different name or a saved free-text value.
  if (value && !options.includes(value)) available.unshift({ value, label: `${value} (saved)` });
  return available;
}

export function AddressFields({
  value, onChange, prefix, errors, readOnly = false,
}: {
  value: RegistryAddress; onChange: (address: RegistryAddress) => void;
  prefix: string; errors: RegistrationErrors; readOnly?: boolean;
}) {
  const { province, city, barangay } = resolveAddressSelection(value);
  const municipalities = municipalitiesFor(province);
  const barangays = barangaysFor(province, city);
  return (
    <div className={styles.grid}>
      <RegistrationSelect label="Province" value={province} options={locationOptions(provinces, province)}
        required={!readOnly} disabled={readOnly} error={errors[`${prefix}.province`]} placeholder="Select a province"
        onChange={(nextProvince) => onChange({ ...value, province: nextProvince, city: "", barangay: "" })} />
      <RegistrationSelect label="City/Municipality" value={city} options={locationOptions(municipalities, city)}
        required={!readOnly} disabled={readOnly || !municipalities.length} error={errors[`${prefix}.city`]}
        placeholder={province ? "Select a city or municipality" : "Select a province first"}
        onChange={(nextCity) => onChange({ ...value, province, city: nextCity, barangay: "" })} />
      <RegistrationSelect label="Barangay" value={barangay} options={locationOptions(barangays, barangay)}
        required={!readOnly} disabled={readOnly || !barangays.length} error={errors[`${prefix}.barangay`]}
        placeholder={city ? "Select a barangay" : "Select a city or municipality first"}
        onChange={(nextBarangay) => onChange({ ...value, province, city, barangay: nextBarangay })} />
      {addressFields.filter(([key]) => key === "street").map(([key, label]) => (
        <RegistrationField key={key} label={label} required={!readOnly} value={value[key]} readOnly={readOnly}
          maxLength={120} error={errors[`${prefix}.${key}`]}
          onChange={(event) => onChange({ ...value, [key]: event.target.value })} />
      ))}
    </div>
  );
}

export function ReviewValues({ items }: { items: [string, string, boolean?][] }) {
  return (
    <dl className={styles.data}>{items.map(([label, value, wide]) => (
      <div key={label} className={wide ? styles.full : undefined}><dt>{label}</dt><dd>{value || "—"}</dd></div>
    ))}</dl>
  );
}
