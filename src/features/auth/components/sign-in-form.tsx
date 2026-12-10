"use client";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import styles from "@/features/auth/sign-in.module.css";

export default function SignInForm({ action }: { action?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <form
      className={styles.form}
      action={action}
      method="post"
      onSubmit={(event) => {
        if (!action) event.preventDefault();
      }}
    >
      <div>
        <label className={styles.label} htmlFor="email">
          Email address
        </label>
        <div className={styles.inputWrap}>
          <Mail size={16} aria-hidden="true" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="name@company.com"
            required
          />
        </div>
      </div>
      <div>
        <label className={styles.label} htmlFor="password">
          Password
        </label>
        <div className={styles.inputWrap}>
          <KeyRound size={16} aria-hidden="true" />
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />
          <button
            type="button"
            className={styles.eye}
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
      </div>
      <button
        type="submit"
        className={`button primary ${styles.submit}`}
        disabled={!action}
        aria-describedby={action ? undefined : "sign-in-status"}
      >
        Sign in <ArrowRight size={16} />
      </button>
      {!action && (
        <p id="sign-in-status" className={styles.notice}>
          Sign-in is currently unavailable. Contact your system administrator
          for access.
        </p>
      )}
    </form>
  );
}
