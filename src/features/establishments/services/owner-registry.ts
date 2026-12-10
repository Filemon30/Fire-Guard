import { makeActivity } from "@/features/audit-logs/services/activity";
import type { ActivityEvent } from "@/features/audit-logs/types";
import type { DashboardState } from "@/store/types";
import type { RegisteredOwner, RegistryAddress } from "../registration-types";
import { fullOwnerName, normalize } from "../schemas/registration-schema";
import { canManageEstablishments } from "./registration-inventory";

export interface OwnerInformationUpdate {
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  phone: string;
  email: string;
  address: RegistryAddress;
  accountUsername: string;
}

function actorFor(state: DashboardState) {
  return { name: state.profile.name, badge: state.profile.badgeNumber };
}

function requireRegistryAdmin(state: DashboardState) {
  if (!canManageEstablishments(state.profile)) {
    throw new Error("Owner account changes require the BFP administrator role.");
  }
}

function phoneDigits(value: string) {
  return value.replace(/\D/g, "").replace(/^63(?=\d{10}$)/, "0");
}

function trimAddress(address: RegistryAddress): RegistryAddress {
  const province = address.province.trim();
  const city = address.city.trim();
  const barangay = address.barangay.trim();
  const street = address.street.trim();
  return {
    province,
    city,
    barangay,
    street,
    complete: [street, barangay, city, province].filter(Boolean).join(", "),
  };
}

function validateUpdate(
  state: DashboardState,
  ownerId: string,
  update: OwnerInformationUpdate,
) {
  if (!update.firstName.trim() || !update.lastName.trim()) {
    throw new Error("Enter the owner's first and last name.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(update.email.trim())) {
    throw new Error("Enter a valid owner email address.");
  }
  if (!/^\d{7,15}$/.test(phoneDigits(update.phone))) {
    throw new Error("Enter a valid owner contact number.");
  }
  const duplicate = (state.owners ?? []).find((owner) =>
    owner.id !== ownerId && (
      normalize(owner.email) === normalize(update.email) ||
      phoneDigits(owner.phone) === phoneDigits(update.phone) ||
      (update.accountUsername.trim() && owner.accountUsername &&
        normalize(owner.accountUsername) === normalize(update.accountUsername))
    ),
  );
  if (duplicate) {
    throw new Error("Another owner already uses this email, contact number, or username.");
  }
}

/**
 * Updates a registered owner record and mirrors the display name and contact
 * number on the linked establishments. Legacy directory entries are
 * materialized into a registered owner record so the edit is preserved.
 */
export function updateOwnerInformation(
  state: DashboardState,
  ownerId: string,
  update: OwnerInformationUpdate,
  linkedEstablishmentIds: string[],
  at: string,
): DashboardState {
  requireRegistryAdmin(state);
  validateUpdate(state, ownerId, update);
  const owners = state.owners ?? [];
  const existing = owners.find((owner) => owner.id === ownerId);
  const nextAddress = trimAddress(update.address);
  const linked = new Set(linkedEstablishmentIds);
  const matchesExistingOwner = (site: DashboardState["establishments"][number]) =>
    Boolean(existing && (
      site.registration?.ownerId === ownerId ||
      (site.owner === fullOwnerName(existing) &&
        phoneDigits(site.contactNumber) === phoneDigits(existing.phone))
    ));

  const base: RegisteredOwner = existing ?? {
    id: ownerId,
    firstName: update.firstName.trim(),
    middleName: update.middleName.trim(),
    lastName: update.lastName.trim(),
    suffix: update.suffix.trim(),
    phone: update.phone.trim(),
    email: update.email.trim().toLowerCase(),
    address: nextAddress,
    accountUsername: update.accountUsername.trim().toLowerCase() || undefined,
    registeredAt: state.establishments
      .filter((site) => linked.has(site.id))
      .reduce<string | undefined>((earliest, site) =>
        !earliest || Date.parse(site.registeredAt) < Date.parse(earliest) ? site.registeredAt : earliest, undefined),
    accountStatus: "active",
    accountUpdatedAt: at,
  };
  const nextOwner: RegisteredOwner = {
    ...base,
    firstName: update.firstName.trim(),
    middleName: update.middleName.trim(),
    lastName: update.lastName.trim(),
    suffix: update.suffix.trim(),
    phone: update.phone.trim(),
    email: update.email.trim().toLowerCase(),
    address: nextAddress,
    accountUsername: update.accountUsername.trim().toLowerCase() || undefined,
  };
  const nextName = fullOwnerName(nextOwner);
  const nextOwners = existing
    ? owners.map((owner) => owner.id === ownerId ? nextOwner : owner)
    : [...owners, nextOwner];
  const establishments = state.establishments.map((site) =>
    (linked.has(site.id) || matchesExistingOwner(site))
      ? { ...site, owner: nextName, contactNumber: nextOwner.phone }
      : site,
  );
  const context = state.establishments.find((site) => linked.has(site.id)) ??
    state.establishments.find(matchesExistingOwner) ??
    null;
  return {
    ...state,
    owners: nextOwners,
    establishments,
    activities: [
      makeActivity({
        kind: "owner-updated",
        title: "Owner information updated",
        description: `${nextName}'s owner record was updated. Recorded by ${state.profile.name} (${state.profile.badgeNumber}).`,
        establishmentId: context?.id ?? null,
        establishmentName: context?.name ?? null,
        createdAt: at,
        tone: "info",
      }),
      ...state.activities,
    ],
  };
}

export type OwnerAccountAction = "suspend" | "reactivate";

export function updateOwnerAccountStatus(
  state: DashboardState,
  ownerId: string,
  action: OwnerAccountAction,
  reason: string,
  at: string,
): DashboardState {
  requireRegistryAdmin(state);
  const owner = (state.owners ?? []).find((item) => item.id === ownerId);
  if (!owner) {
    throw new Error("Only registered owner accounts can be suspended or reactivated.");
  }
  const note = reason.trim();
  const suspending = action === "suspend";
  if (suspending && !note) {
    throw new Error("Enter a reason before suspending the owner account.");
  }
  const current = owner.accountStatus ?? "active";
  if ((suspending && current === "suspended") || (!suspending && current === "active")) {
    throw new Error(`The owner account is already ${current}.`);
  }
  const next: RegisteredOwner = {
    ...owner,
    accountStatus: suspending ? "suspended" : "active",
    accountStatusReason: suspending ? note : undefined,
    accountUpdatedAt: at,
  };
  const name = fullOwnerName(owner);
  const context = state.establishments.find((site) =>
    site.registration?.ownerId === ownerId ||
    (site.owner === name && phoneDigits(site.contactNumber) === phoneDigits(owner.phone)),
  ) ?? null;
  const title = suspending ? "Owner account suspended" : "Owner account reactivated";
  const description = suspending
    ? `${name}'s owner account was suspended. Reason: ${note}. Monitoring and fire detection records are unaffected.`
    : `${name}'s owner account was reactivated.`;
  const tone: ActivityEvent["tone"] = suspending ? "warning" : "success";
  return {
    ...state,
    owners: state.owners!.map((item) => item.id === ownerId ? next : item),
    activities: [
      makeActivity({
        kind: suspending ? "account-suspended" : "account-reactivated",
        title,
        description: `${description} Recorded by ${state.profile.name} (${state.profile.badgeNumber}).`,
        establishmentId: context?.id ?? null,
        establishmentName: context?.name ?? null,
        createdAt: at,
        tone,
      }),
      ...state.activities,
    ],
  };
}
