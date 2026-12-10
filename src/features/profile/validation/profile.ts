import type { AdminProfile } from "../types";

export function validateProfile(draft: AdminProfile) {
  const nameValid = draft.name.trim().length >= 3;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim());
  const phoneValid = draft.phone.replace(/\D/g, "").length >= 10;
  return { nameValid, emailValid, phoneValid };
}
