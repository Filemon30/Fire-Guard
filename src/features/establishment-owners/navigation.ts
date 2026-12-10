import { MODULE_PATHS } from "@/config/admin-navigation";

export const ESTABLISHMENT_OWNERS_PATH = MODULE_PATHS.establishments;

export function isRegistryIdentifier(value: string) {
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(value);
}

export function getRegisteredEstablishmentsPath(ownerId: string, establishmentId?: string) {
  const path = `${ESTABLISHMENT_OWNERS_PATH}/${encodeURIComponent(ownerId)}`;
  return establishmentId ? `${path}?${new URLSearchParams({ establishment: establishmentId })}` : path;
}

export function getEstablishmentRecordPath(establishmentId: string) {
  return `${ESTABLISHMENT_OWNERS_PATH}?${new URLSearchParams({ view: establishmentId })}`;
}
