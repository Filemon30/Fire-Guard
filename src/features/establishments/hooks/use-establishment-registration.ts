import { useCallback, useState } from "react";
import type { RegistrationDraft } from "../registration-types";

export type RegistrationPatch = (
  change: Partial<RegistrationDraft> | ((draft: RegistrationDraft) => Partial<RegistrationDraft>),
) => void;

export function useEstablishmentRegistration(initial: () => RegistrationDraft) {
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const patch: RegistrationPatch = useCallback((change) => {
    setDirty(true);
    setDraft((value) => {
      const next = typeof change === "function" ? change(value) : change;
      return { ...value, confirmed: false, ...next };
    });
  }, []);
  return { draft, dirty, patch };
}
