import { ESTABLISHMENT_CATEGORIES } from "../registration-options";
import type {
  FloorDraft,
  RegisteredOwner,
  RegistrationDraft,
  RoomDraft,
} from "../registration-types";
import type { Establishment } from "../types";

export function newRoom(): RoomDraft {
  return { id: crypto.randomUUID(), name: "", number: "", type: "", description: "" };
}

export function floorName(level: number) {
  if (level === 1) return "Ground Floor";
  const suffix =
    level % 100 >= 11 && level % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[level % 10] ?? "th");
  return `${level}${suffix} Floor`;
}

export function newFloor(level: number): FloorDraft {
  return {
    id: crypto.randomUUID(),
    number: String(level),
    name: floorName(level),
    description: "",
    plan: null,
    rooms: [],
  };
}

export function createRegistrationDraft(
  establishment: Establishment | undefined,
  owners: RegisteredOwner[],
  preselectedOwnerId?: string,
): RegistrationDraft {
  const record = establishment?.registration;
  const linkedOwner = owners.find((item) => item.id === record?.ownerId);
  const selectedOwner = owners.find((item) => item.id === preselectedOwnerId) ?? linkedOwner;
  const nameParts = (selectedOwner
    ? [selectedOwner.firstName, selectedOwner.middleName, selectedOwner.lastName, selectedOwner.suffix].filter(Boolean).join(" ")
    : establishment?.owner ?? "").trim().split(/\s+/);
  const defaultAddress = {
    province: "Bukidnon",
    city: "Valencia City",
    barangay: "",
    street: "",
    complete: "",
  };
  const category = record?.category ?? establishment?.type ?? "";
  return {
    ownerMode: selectedOwner ? "existing" : "new",
    ownerId: selectedOwner?.id ?? "",
    owner: {
      firstName: selectedOwner?.firstName ?? nameParts[0] ?? "",
      middleName: selectedOwner?.middleName ?? nameParts.slice(1, -1).join(" "),
      lastName: selectedOwner?.lastName ?? (nameParts.length > 1 ? nameParts.at(-1)! : ""),
      suffix: selectedOwner?.suffix ?? "",
      phone: selectedOwner?.phone ?? establishment?.contactNumber ?? "",
      email: selectedOwner?.email ?? "",
      address: selectedOwner ? { ...selectedOwner.address } : { ...defaultAddress },
    },
    name: establishment?.name ?? "",
    category: category && !ESTABLISHMENT_CATEGORIES.includes(category) ? "Other" : category,
    customCategory: category && !ESTABLISHMENT_CATEGORIES.includes(category) ? category : "",
    classification: record?.classification ?? establishment?.type ?? "",
    phone: establishment?.contactNumber ?? selectedOwner?.phone ?? "",
    email: record?.email ?? "",
    description: establishment?.description ?? "",
    address: establishment
      ? {
          province: establishment.province,
          city: establishment.city,
          barangay: establishment.barangay,
          street: record?.street ?? "",
          complete: establishment.address,
        }
      : { ...defaultAddress },
    location: establishment
      ? { latitude: establishment.latitude, longitude: establishment.longitude }
      : null,
    floors: establishment?.floors.map((floor) => ({
      id: floor.id,
      number: floor.number ?? String(floor.level),
      name: floor.label,
      description: floor.description ?? "",
      plan: floor.plan ?? null,
      rooms: floor.rooms.map((room) => ({
        id: room.id,
        name: room.name,
        number: room.number,
        type: room.type ?? "",
        description: room.description ?? "",
      })),
    })) ?? [],
    confirmed: false,
  };
}
