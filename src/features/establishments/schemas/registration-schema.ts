import type { DashboardState } from "@/store/types";
import type {
  Coordinates,
  FloorPlan,
  OwnerInformation,
  RegistrationDraft,
  RegistryAddress,
} from "../registration-types";
import {
  BUSINESS_CLASSIFICATIONS,
  ESTABLISHMENT_CATEGORIES,
  MAX_FLOORS,
  MAX_PLAN_BYTES,
  MAX_ROOMS_PER_FLOOR,
  MAX_TOTAL_ROOMS,
  registrationStep,
  ROOM_TYPES,
} from "../registration-options";

export type RegistrationErrors = Record<string, string>;
export interface AccountCredentials {
  password: string;
  confirmation: string;
}
export const normalize = (value: string) =>
  value.trim().toLocaleLowerCase().replace(/\s+/g, " ");
const validEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) && value.length <= 254;
const phoneDigits = (value: string) =>
  value.replace(/\D/g, "").replace(/^63(?=\d{10}$)/, "0");
const validPhone = (value: string) =>
  /^\+?[\d ()-]+$/.test(value.trim()) && /^\d{7,15}$/.test(phoneDigits(value));
const hasText = (value: string, max = 120) =>
  value.trim().length > 0 && value.length <= max;

export const addressFields = [
  ["province", "Province"],
  ["city", "City/Municipality"],
  ["barangay", "Barangay"],
  ["street", "Street/Purok"],
] as const;

export function validCoordinates(location: Coordinates | null): location is Coordinates {
  return Boolean(
    location &&
      Number.isFinite(location.latitude) &&
      Number.isFinite(location.longitude) &&
      Math.abs(location.latitude) <= 90 &&
      Math.abs(location.longitude) <= 180,
  );
}

export function validFloorPlan(plan: FloorPlan) {
  const mimeTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
  if (
    !mimeTypes.includes(plan.mime) ||
    !hasText(plan.name, 255) ||
    !Number.isInteger(plan.size) ||
    plan.size <= 0 ||
    plan.size > MAX_PLAN_BYTES
  ) {
    return false;
  }
  const prefix = `data:${plan.mime};base64,`;
  return (
    plan.data.startsWith(prefix) &&
    plan.data.length === prefix.length + Math.ceil(plan.size / 3) * 4 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(plan.data.slice(prefix.length))
  );
}

function validateAddress(
  errors: RegistrationErrors,
  value: RegistryAddress,
  scope: string,
) {
  for (const [key, label] of addressFields) {
    if (!hasText(value[key], 120)) {
      errors[`${scope}.${key}`] = `Enter a valid ${label.toLowerCase()}.`;
    }
  }
}

export function formatRegistryAddress(value: RegistryAddress) {
  return [value.street, value.barangay, value.city, value.province]
    .filter(Boolean)
    .join(", ");
}

export function fullOwnerName(owner: OwnerInformation) {
  return [owner.firstName, owner.middleName, owner.lastName, owner.suffix]
    .filter(Boolean)
    .join(" ");
}

export function ownerAccountUsername(draft: RegistrationDraft) {
  return (
    draft.accountUsername ??
    draft.owner.lastName.trim().toLocaleLowerCase().replace(/\s+/g, ".")
  );
}

export function validateRegistrationStep(
  step: number,
  draft: RegistrationDraft,
  state: DashboardState,
  recordId?: string,
  credentials?: AccountCredentials,
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const owners = state.owners ?? [];

  if (step === registrationStep.owner) {
    if (draft.ownerMode === "legacy") return errors;
    if (draft.ownerMode === "existing") {
      if (!draft.ownerId) errors.ownerId = "Select a registered establishment owner.";
      else if (!owners.some((owner) => owner.id === draft.ownerId)) {
        errors.ownerId = "The selected owner is unavailable in the local registry.";
      }
      return errors;
    }
    const owner = draft.owner;
    if (!hasText(owner.firstName)) errors.firstName = "Enter the owner's first name.";
    if (!hasText(owner.lastName)) errors.lastName = "Enter the owner's last name.";
    if (!validEmail(owner.email)) errors.ownerEmail = "Enter a valid email address.";
    if (!validPhone(owner.phone)) errors.ownerPhone = "Enter a valid contact number.";
    validateAddress(errors, owner.address, "ownerAddress");
    const duplicate = owners.find(
      (existing) =>
        normalize(existing.email) === normalize(owner.email) ||
        phoneDigits(existing.phone) === phoneDigits(owner.phone) ||
        (normalize(fullOwnerName(existing)) === normalize(fullOwnerName(owner)) &&
          phoneDigits(existing.phone) === phoneDigits(owner.phone)),
    );
    if (duplicate) {
      errors.ownerId =
        "An owner already uses this name, email, or contact number. Add the establishment from that owner’s page.";
    }
  }

  if (step === registrationStep.establishment) {
    if (!hasText(draft.name)) errors.name = "Enter an establishment name.";
    if (!ESTABLISHMENT_CATEGORIES.includes(draft.category)) {
      errors.category = "Select an establishment type.";
    }
    if (draft.category === "Other" && !hasText(draft.customCategory)) {
      errors.customCategory = "Enter the establishment type.";
    }
    if (!BUSINESS_CLASSIFICATIONS.includes(draft.classification)) {
      errors.classification = "Select a business classification.";
    }
    if (!validPhone(draft.phone)) errors.phone = "Enter a valid contact number.";
    if (draft.email.trim() && !validEmail(draft.email)) {
      errors.email = "Enter a valid email address.";
    }
    if (draft.description.length > 500) {
      errors.description = "Keep the establishment description under 500 characters.";
    }
    const location = draft.location;
    if (
      state.establishments.some(
        (item) =>
          item.id !== recordId &&
          normalize(item.name) === normalize(draft.name) &&
          (normalize(item.address) === normalize(formatRegistryAddress(draft.address)) ||
            (location &&
              Math.abs(item.latitude - location.latitude) < 0.0001 &&
              Math.abs(item.longitude - location.longitude) < 0.0001)),
      )
    ) {
      errors.name =
        "An establishment with this name already exists at this address or location.";
    }
  }

  if (step === registrationStep.layout) {
    const floors = new Map(draft.floors.map((floor) => [floor.id, floor]));
    const floorNumbers = new Set<string>();
    const floorNames = new Set<string>();
    const roomIds = new Set<string>();
    if (draft.floors.length > MAX_FLOORS || floors.size !== draft.floors.length) {
      errors.floors = `Configure at most ${MAX_FLOORS} floors.`;
    }
    if (
      draft.floors.reduce((sum, floor) => sum + floor.rooms.length, 0) >
      MAX_TOTAL_ROOMS
    ) {
      errors.floors = `Configure at most ${MAX_TOTAL_ROOMS} monitored rooms.`;
    }
    for (const floor of draft.floors) {
      const number = normalize(floor.number);
      const name = normalize(floor.name);
      if (!hasText(floor.number, 40)) {
        errors[floor.id] = "Enter a floor number or level.";
      } else if (floorNumbers.has(number)) {
        errors[floor.id] = "Enter a unique floor number or level.";
      }
      if (!hasText(floor.name) || floorNames.has(name)) {
        errors[floor.id] = "Enter a unique floor name.";
      }
      floorNumbers.add(number);
      floorNames.add(name);
      if (floor.plan && !validFloorPlan(floor.plan)) {
        errors[floor.id] = "Replace or remove the invalid floor plan.";
      }
      const numbers = new Set<string>();
      if (floor.rooms.length > MAX_ROOMS_PER_FLOOR) {
        errors[floor.id] = "Too many rooms on this floor.";
      }
      for (const room of floor.rooms) {
        const roomNumber = normalize(room.number);
        if (
          !hasText(room.name) ||
          !hasText(room.number, 40) ||
          (room.type && !ROOM_TYPES.includes(room.type)) ||
          numbers.has(roomNumber) ||
          roomIds.has(room.id)
        ) {
          errors[room.id] =
            "Enter a name and unique room number on this floor.";
        }
        roomIds.add(room.id);
        numbers.add(roomNumber);
      }
    }
  }

  if (step === registrationStep.location && !validCoordinates(draft.location)) {
    errors.location = "Select a valid establishment location on the map.";
  }

  if (step === registrationStep.account) {
    const username = ownerAccountUsername(draft);
    if (!/^[a-zA-Z0-9._-]{1,50}$/.test(username)) {
      errors.accountUsername = "Use 1 to 50 letters, numbers, dots, underscores, or hyphens.";
    } else if (
      state.owners?.some(
        (owner) =>
          owner.accountUsername &&
          normalize(owner.accountUsername) === normalize(username),
      )
    ) {
      errors.accountUsername = "This username is already in the owner registry.";
    }
    if (
      !credentials?.password ||
      credentials.password.length < 8 ||
      credentials.password.length > 128
    ) {
      errors.accountPassword = "Enter a password with 8 to 128 characters.";
    }
    if (!credentials?.confirmation) {
      errors.accountPasswordConfirmation = "Re-enter the password to confirm it.";
    } else if (credentials.password !== credentials.confirmation) {
      errors.accountPasswordConfirmation = "The passwords do not match.";
    }
  }

  if (step === registrationStep.confirmation && !draft.confirmed) {
    errors.confirmed = "Confirm that the registration information is accurate.";
  }
  return errors;
}

export type RegistrationFlow = "owner" | "establishment" | "edit";

export function flowSteps(flow: RegistrationFlow): number[] {
  const { owner, establishment, layout, location, account, confirmation } =
    registrationStep;
  if (flow === "edit") return [establishment, layout, location, confirmation];
  if (flow === "establishment") {
    return [establishment, layout, location, confirmation];
  }
  return [owner, establishment, layout, location, account, confirmation];
}

export function firstInvalidStep(
  draft: RegistrationDraft,
  state: DashboardState,
  recordId?: string,
  credentials?: AccountCredentials,
  flow: RegistrationFlow = recordId ? "edit" : draft.ownerMode === "existing" ? "establishment" : "owner",
) {
  return flowSteps(flow).find(
    (step) =>
      Object.keys(
        validateRegistrationStep(step, draft, state, recordId, credentials),
      ).length > 0,
  );
}
