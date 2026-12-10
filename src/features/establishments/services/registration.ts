import { makeActivity } from "@/features/audit-logs/services/activity";
import type { ActivityEvent, ActivityKind } from "@/features/audit-logs/types";
import { isIncidentActive } from "@/features/incidents-reports/types";
import type { DashboardState } from "@/store/types";
import { MAX_REGISTRY_PLAN_BYTES } from "../registration-options";
import type {
  RegisteredOwner,
  RegistryAddress,
  RegistrationDraft,
} from "../registration-types";
import {
  firstInvalidStep,
  formatRegistryAddress,
  fullOwnerName,
  ownerAccountUsername,
  type AccountCredentials,
  type RegistrationFlow,
} from "../schemas/registration-schema";
import type { Establishment, Floor, InstallationRecord } from "../types";
import { canManageEstablishments } from "./registration-inventory";
import { createInitialInstallationRecord } from "./installation-status";

export type RegistryMutation = (state: DashboardState) => DashboardState;

const trimAddress = (address: RegistryAddress): RegistryAddress => {
  const province = address.province.trim();
  const city = address.city.trim();
  const barangay = address.barangay.trim();
  const street = address.street.trim();
  return {
    province,
    city,
    barangay,
    street,
    complete: formatRegistryAddress({ province, city, barangay, street, complete: "" }),
  };
};

const optionalText = (value: string) => value.trim() || undefined;

function actorFor(state: DashboardState) {
  return { name: state.profile.name, badge: state.profile.badgeNumber };
}

function requireRegistryAdmin(state: DashboardState) {
  if (!canManageEstablishments(state.profile)) {
    throw new Error("Establishment changes require the BFP administrator role.");
  }
}

export function registryActivity(
  state: DashboardState,
  kind: ActivityKind,
  title: string,
  description: string,
  subject: Establishment,
  at: string,
  tone: ActivityEvent["tone"] = "info",
) {
  const actor = actorFor(state);
  return {
    ...makeActivity({
      kind,
      title,
      description: `${description} Recorded by ${actor.name} (${actor.badge}).`,
      establishmentId: subject.id,
      establishmentName: subject.name,
      createdAt: at,
      tone,
    }),
    actor,
  };
}

function buildFloors(
  draft: RegistrationDraft,
  old: Establishment | undefined,
): Floor[] {
  return draft.floors.map((floor, index) => ({
    id: floor.id,
    level: index + 1,
    number: floor.number.trim(),
    label: floor.name.trim(),
    description: floor.description.trim(),
    plan: floor.plan ?? undefined,
    rooms: floor.rooms.map((room) => ({
      id: room.id,
      floorId: floor.id,
      number: room.number.trim(),
      name: room.name.trim(),
      type: room.type.trim() || undefined,
      description: room.description.trim(),
      zone:
        old?.floors
          .flatMap((item) => item.rooms)
          .find((item) => item.id === room.id)?.zone ?? "",
    })),
  }));
}

function assertDevicesRemainPlaced(
  state: DashboardState,
  id: string,
  old: Establishment | undefined,
  floors: Floor[],
) {
  if (!old) return;
  const floorIds = new Set(floors.map((floor) => floor.id));
  const roomIds = new Set(floors.flatMap((floor) => floor.rooms.map((room) => room.id)));
  const removedFloors = old.floors.filter((floor) => !floorIds.has(floor.id));
  const removedRooms = old.floors
    .flatMap((floor) => floor.rooms)
    .filter((room) => !roomIds.has(room.id));
  const devices = state.devices.filter((device) => device.establishmentId === id);
  const detachedFloor = removedFloors.find((floor) =>
    devices.some(
      (device) =>
        device.floorId === floor.id ||
        floor.rooms.some((room) => room.id === device.roomId),
    ),
  );
  if (detachedFloor) {
    throw new Error(
      `${detachedFloor.label} still has associated control panels or sensors. Resolve those device associations before removing the floor.`,
    );
  }
  const detachedRoom = removedRooms.find((room) =>
    devices.some((device) => device.roomId === room.id),
  );
  if (detachedRoom) {
    throw new Error(
      `${detachedRoom.name} still has associated control panels or sensors. Resolve those device associations before removing the room.`,
    );
  }
}

function nextInstallationRecords(
  state: DashboardState,
  establishment: Establishment,
  layoutChanged: boolean,
  at: string,
): InstallationRecord[] {
  const records = state.installationRecords ?? [];
  const current = records.find((record) => record.establishmentId === establishment.id);
  if (!current) {
    return [...records, createInitialInstallationRecord(establishment, at)];
  }
  if (!layoutChanged) return records;
  // Adding monitored areas creates new installation requirements. Reducing
  // the layout never lowers an existing requirement automatically.
  const rooms = establishment.floors.reduce(
    (total, floor) => total + floor.rooms.length,
    0,
  );
  const sensorsRequired = Math.max(current.sensorsRequired, Math.max(1, rooms));
  if (sensorsRequired === current.sensorsRequired) return records;
  return records.map((record) =>
    record.establishmentId === establishment.id
      ? { ...record, sensorsRequired, updatedAt: at }
      : record,
  );
}

export function saveEstablishmentRegistration(
  state: DashboardState,
  draft: RegistrationDraft,
  id: string,
  flow: RegistrationFlow,
  at: string,
  credentials?: AccountCredentials,
): DashboardState {
  requireRegistryAdmin(state);
  const old = state.establishments.find((item) => item.id === id);
  if (flow === "edit" && !old) {
    throw new Error("The establishment is no longer available. Reopen the record before saving.");
  }
  if (flow !== "edit" && old) {
    throw new Error("The establishment record changed. Reopen the registration form before saving.");
  }
  if (firstInvalidStep(draft, state, old?.id, credentials, flow) !== undefined) {
    throw new Error("Some registration details are incomplete or conflict with the current registry.");
  }

  let owners = state.owners ?? [];
  const address = trimAddress(draft.address);
  const floors = buildFloors(draft, old);
  const totalPlanBytes = [
    ...state.establishments.filter((item) => item.id !== id).flatMap((item) => item.floors),
    ...floors,
  ].reduce((bytes, floor) => bytes + (floor.plan?.size ?? 0), 0);
  if (totalPlanBytes > MAX_REGISTRY_PLAN_BYTES) {
    throw new Error(
      "This browser registry allows up to 2 MB of floor plans. Remove a plan or use a smaller file.",
    );
  }
  assertDevicesRemainPlaced(state, id, old, floors);

  let owner: RegisteredOwner | undefined;
  if (flow === "owner") {
    owner = {
      ...draft.owner,
      id: crypto.randomUUID(),
      firstName: draft.owner.firstName.trim(),
      middleName: draft.owner.middleName.trim(),
      lastName: draft.owner.lastName.trim(),
      suffix: draft.owner.suffix.trim(),
      phone: draft.owner.phone.trim(),
      email: draft.owner.email.trim().toLowerCase(),
      address: trimAddress(draft.owner.address),
      accountUsername: ownerAccountUsername(draft).trim().toLowerCase(),
      registeredAt: at,
      accountStatus: "active",
      accountUpdatedAt: at,
    };
    owners = [...owners, owner];
  } else if (flow === "establishment") {
    owner = owners.find((item) => item.id === draft.ownerId);
    if (!owner) {
      throw new Error("The establishment owner is unavailable. Reopen the form from the owner record before registering the establishment.");
    }
  }

  const layoutChanged = !old || JSON.stringify(old.floors) !== JSON.stringify(floors);
  const common: Establishment = {
    id,
    name: draft.name.trim(),
    owner: owner ? fullOwnerName(owner) : old?.owner ?? "",
    contactNumber: draft.phone.trim(),
    address: address.complete,
    barangay: address.barangay,
    city: address.city,
    province: address.province,
    latitude: draft.location!.latitude,
    longitude: draft.location!.longitude,
    type: draft.classification as Establishment["type"],
    floors,
    registeredAt: old?.registeredAt ?? at,
    layoutUpdatedAt: layoutChanged ? at : old?.layoutUpdatedAt,
    description: optionalText(draft.description),
    registration: old?.registration
      ? {
          ...old.registration,
          category:
            draft.category === "Other" ? draft.customCategory.trim() : draft.category,
          classification: draft.classification,
          email: draft.email.trim(),
          street: address.street,
          updatedAt: at,
        }
      : {
          ownerId: owner?.id ?? draft.ownerId,
          category:
            draft.category === "Other" ? draft.customCategory.trim() : draft.category,
          classification: draft.classification,
          email: draft.email.trim(),
          street: address.street,
          registeredBy: actorFor(state),
          updatedAt: at,
          commissionedAt: null,
          maintenance: false,
        },
  };

  const activity: ActivityEvent[] = [];
  if (flow === "owner" && owner) {
    activity.push(
      makeActivity({
        kind: "owner-registered",
        title: "Establishment owner registered",
        description: `${fullOwnerName(owner)} was registered with ${common.name}. Recorded by ${state.profile.name} (${state.profile.badgeNumber}).`,
        establishmentId: id,
        establishmentName: common.name,
        createdAt: at,
        tone: "success",
      }),
    );
  }
  activity.push(
    registryActivity(
      state,
      old ? "establishment-updated" : "establishment-registered",
      old ? "Establishment updated" : "Establishment registered",
      old
        ? `${common.name}’s information and layout were updated.`
        : `${common.name} was registered and is available immediately.`,
      common,
      at,
      "success",
    ),
  );

  return {
    ...state,
    owners,
    establishments: old
      ? state.establishments.map((item) => (item.id === id ? common : item))
      : [common, ...state.establishments],
    installationRecords: nextInstallationRecords(state, common, layoutChanged, at),
    activities: [...activity, ...state.activities],
  };
}

export function updateRegistryMonitoring(
  state: DashboardState,
  id: string,
  action: "commission" | "start-maintenance" | "end-maintenance",
  at: string,
): DashboardState {
  requireRegistryAdmin(state);
  const establishment = state.establishments.find((item) => item.id === id);
  if (!establishment?.registration) {
    throw new Error("Open a registered establishment to manage its monitoring.");
  }
  const devices = state.devices.filter((device) => device.establishmentId === id);
  if (!devices.length) {
    throw new Error("The establishment has no registered devices to monitor.");
  }
  if (
    action === "commission" &&
    (!devices.some((device) => device.kind === "control-panel" && device.floorId) ||
      !devices.some((device) => device.panelId && device.roomId && device.channel))
  ) {
    throw new Error(
      "Commissioning requires a panel and at least one detector assigned to a room and channel.",
    );
  }
  const record = { ...establishment.registration, updatedAt: at };
  if (action === "commission") record.commissionedAt = at;
  else record.maintenance = action === "start-maintenance";
  const title =
    action === "commission"
      ? "Simulation commissioning recorded"
      : action === "start-maintenance"
        ? "Maintenance started"
        : "Maintenance ended";
  return {
    ...state,
    establishments: state.establishments.map((item) =>
      item.id === id ? { ...item, registration: record } : item,
    ),
    activities: [
      registryActivity(
        state,
        "monitoring-updated",
        title,
        `${title} for ${establishment.name}.`,
        establishment,
        at,
      ),
      ...state.activities,
    ],
  };
}
