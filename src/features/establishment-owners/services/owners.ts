import { fullOwnerName } from "@/features/establishments/schemas/registration-schema";
import type {
  OwnerAccountStatus,
  RegisteredOwner,
} from "@/features/establishments/registration-types";
import type {
  EstablishmentRuntime,
  InstallationCompletionStatus,
} from "@/features/establishments/types";
import {
  aggregateInstallationStatus,
} from "@/features/establishments/services/installation-status";

export interface OwnerDirectoryRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  accountUsername?: string;
  address: string;
  registeredAt: string | null;
  legacy: boolean;
  accountStatus: OwnerAccountStatus | null;
  accountStatusReason?: string;
  accountUpdatedAt?: string;
  ownerRecord: RegisteredOwner | null;
  establishments: EstablishmentRuntime[];
}

function phoneDigits(value: string) {
  return value.replace(/\D/g, "").replace(/^63(?=\d{10}$)/, "0");
}

function ownerContactKey(name: string, phone: string) {
  const normalizedName = name.trim().toLowerCase().replace(/\s+/g, " ");
  const digits = phoneDigits(phone);
  return normalizedName && digits ? JSON.stringify([normalizedName, digits]) : "";
}

function earliestRegistration(establishments: EstablishmentRuntime[]) {
  return establishments.reduce<string | null>((earliest, item) => {
    const time = Date.parse(item.registeredAt);
    return Number.isFinite(time) && (earliest === null || time < Date.parse(earliest)) ? item.registeredAt : earliest;
  }, null);
}

export function buildOwnerDirectory(owners: RegisteredOwner[], establishments: EstablishmentRuntime[]) {
  const registered = new Map<string, OwnerDirectoryRecord>();
  for (const owner of owners) {
    registered.set(owner.id, {
      id: owner.id,
      name: fullOwnerName(owner),
      phone: owner.phone,
      email: owner.email,
      accountUsername: owner.accountUsername,
      address: owner.address.complete,
      registeredAt: owner.registeredAt ?? null,
      legacy: false,
      accountStatus: owner.accountStatus ?? "active",
      accountStatusReason: owner.accountStatusReason,
      accountUpdatedAt: owner.accountUpdatedAt,
      ownerRecord: owner,
      establishments: [],
    });
  }

  const registeredByContact = new Map(
    [...registered.values()].flatMap((owner) => {
      const key = ownerContactKey(owner.name, owner.phone);
      return key ? [[key, owner.id] as const] : [];
    }),
  );
  const legacy = new Map<string, OwnerDirectoryRecord>();
  for (const site of establishments) {
    const contactKey = ownerContactKey(site.owner, site.contactNumber);
    const contactOwnerId = contactKey ? registeredByContact.get(contactKey) : undefined;
    const explicitOwner = registered.get(site.registration?.ownerId ?? "") ??
      (contactOwnerId ? registered.get(contactOwnerId) : undefined);
    if (explicitOwner) {
      explicitOwner.establishments.push(site);
      continue;
    }

    // Older sites stored a name and phone on the establishment itself.
    const key = contactKey || site.id;
    const previous = legacy.get(key);
    if (previous) {
      previous.establishments.push(site);
      if (site.id < previous.id.slice("legacy-".length)) previous.id = `legacy-${site.id}`;
    } else {
      legacy.set(key, {
        id: `legacy-${site.id}`,
        name: site.owner || "Owner name unavailable",
        phone: site.contactNumber,
        email: "",
        address: "",
        registeredAt: null,
        legacy: true,
        accountStatus: null,
        ownerRecord: null,
        establishments: [site],
      });
    }
  }

  const directory = [...registered.values(), ...legacy.values()];
  for (const owner of directory) {
    // Owner creation timestamps may be absent in older browser registries.
    owner.registeredAt ??= earliestRegistration(owner.establishments);
  }
  return directory;
}

export const ownerColumns = [
  { key: "name", label: "Owner Name" },
  { key: "establishments", label: "Registered Establishments" },
  { key: "panels", label: "Control Panels" },
  { key: "installation", label: "Installation Status" },
] as const;

const collator = new Intl.Collator("en-PH", { sensitivity: "base", numeric: true });

export function ownerControlPanelCount(owner: OwnerDirectoryRecord) {
  return owner.establishments.reduce((total, site) => total + site.panels, 0);
}

export function ownerDedicatedSensorCount(owner: OwnerDirectoryRecord) {
  return owner.establishments.reduce(
    (total, site) => total + site.smokeDetectors + site.heatDetectors,
    0,
  );
}

export function ownerInstallationStatus(owner: OwnerDirectoryRecord): InstallationCompletionStatus | null {
  return aggregateInstallationStatus(owner.establishments.map((site) => site.installationState));
}

export function searchOwners(owners: OwnerDirectoryRecord[], query: string) {
  const term = query.trim().toLowerCase();
  const digits = /^[\d+().\s-]+$/.test(term) ? phoneDigits(term) : "";
  const matches = owners.filter((owner) =>
    !term || [owner.name, owner.id, owner.email, owner.accountUsername ?? "", owner.phone].some((value) => value.toLowerCase().includes(term)) ||
    Boolean(digits && phoneDigits(owner.phone).includes(digits)),
  );
  return matches.sort((a, b) => collator.compare(a.name, b.name) || collator.compare(a.id, b.id));
}

export type OwnerSort = "name" | "establishments" | "panels";

export const OWNER_SORT_LABELS: Record<OwnerSort, string> = {
  name: "Owner name (A–Z)",
  establishments: "Most registered establishments",
  panels: "Most control panels",
};

export function sortOwnerDirectory(owners: OwnerDirectoryRecord[], sort: OwnerSort) {
  const list = [...owners];
  return list.sort((a, b) => {
    if (sort === "establishments") {
      return b.establishments.length - a.establishments.length ||
        collator.compare(a.name, b.name);
    }
    if (sort === "panels") {
      return ownerControlPanelCount(b) - ownerControlPanelCount(a) ||
        collator.compare(a.name, b.name);
    }
    return collator.compare(a.name, b.name) || collator.compare(a.id, b.id);
  });
}

export function summarizeOwner(owner: OwnerDirectoryRecord) {
  return {
    sites: owner.establishments.length,
    installation: ownerInstallationStatus(owner),
    active: owner.establishments.filter((site) => site.installationStatus === "active-monitoring").length,
    panels: ownerControlPanelCount(owner),
    detectors: ownerDedicatedSensorCount(owner),
    partiallyInstalled: owner.establishments.filter((site) => site.installationState === "partially-installed").length,
    notInstalled: owner.establishments.filter((site) => site.installationState === "not-installed").length,
  };
}
