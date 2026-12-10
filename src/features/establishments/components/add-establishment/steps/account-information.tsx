import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { RegistrationErrors } from "../../../schemas/registration-schema";
import { RegistrationField } from "../registration-fields";
import styles from "../registration.module.css";

export function AccountInformationStep({
  username, errors, password, confirmation, passwordRequired = true,
  onUsernameChange, onPasswordChange, onConfirmationChange,
}: {
  username: string;
  errors: RegistrationErrors;
  password: string;
  confirmation: string;
  passwordRequired?: boolean;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onConfirmationChange: (value: string) => void;
}) {
  const passwordErrorId = useId();
  const confirmationErrorId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  return (
    <section className={styles.section}>
      <p className={styles.notice}>
        {!passwordRequired && "Password entry is optional when editing. "}
        Password entries are checked for a match and are not saved in the local registry.
      </p>
      <div className={styles.grid}>
        <RegistrationField label="Username" required wide value={username}
          error={errors.accountUsername} autoCapitalize="none" autoComplete="username" spellCheck={false} maxLength={50}
          onChange={(event) => onUsernameChange(event.target.value)} />
        <label className={styles.field}>
          <span>Password{passwordRequired && <span aria-hidden="true" className={styles.required}>*</span>}</span>
          <span className={styles.passwordControl}>
            <input className={styles.input} type={showPassword ? "text" : "password"} value={password}
              required={passwordRequired} autoComplete="new-password" minLength={8} maxLength={128}
              aria-invalid={errors.accountPassword ? true : undefined}
              aria-describedby={errors.accountPassword ? passwordErrorId : undefined}
              onChange={(event) => onPasswordChange(event.target.value)} />
            <button type="button" className={styles.passwordToggle} aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>
              {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </span>
          {errors.accountPassword && <span className={styles.error} id={passwordErrorId}>{errors.accountPassword}</span>}
        </label>
        <label className={styles.field}>
          <span>Re-enter password{passwordRequired && <span aria-hidden="true" className={styles.required}>*</span>}</span>
          <span className={styles.passwordControl}>
            <input className={styles.input} type={showConfirmation ? "text" : "password"} value={confirmation}
              required={passwordRequired} autoComplete="new-password" minLength={8} maxLength={128}
              aria-invalid={errors.accountPasswordConfirmation ? true : undefined}
              aria-describedby={errors.accountPasswordConfirmation ? confirmationErrorId : undefined}
              onChange={(event) => onConfirmationChange(event.target.value)} />
            <button type="button" className={styles.passwordToggle}
              aria-label={showConfirmation ? "Hide re-entered password" : "Show re-entered password"}
              aria-pressed={showConfirmation} onClick={() => setShowConfirmation((value) => !value)}>
              {showConfirmation ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            </button>
          </span>
          {errors.accountPasswordConfirmation && <span className={styles.error} id={confirmationErrorId}>{errors.accountPasswordConfirmation}</span>}
        </label>
      </div>
    </section>
  );
}
