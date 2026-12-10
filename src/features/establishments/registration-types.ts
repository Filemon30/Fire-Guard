import type { Device } from "@/features/control-panels/types";

export interface RegistryAddress {
  province: string;
  city: string;
  barangay: string;
  street: string;
  complete: string;
}

export interface OwnerInformation {
  firstName: string;
  middleName: string;
  lastName: string;
  suffix: string;
  phone: string;
  email: string;
  address: RegistryAddress;
}

export type OwnerAccountStatus = "active" | "suspended";

export interface RegisteredOwner extends OwnerInformation {
  id: string;
  accountUsername?: string;
  /** @deprecated Kept so older browser registry records remain readable. */
  accountEmail?: string;
  registeredAt?: string;
  accountStatus?: OwnerAccountStatus;
  accountStatusReason?: string;
  accountUpdatedAt?: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type FloorPlanMime = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export interface FloorPlan {
  name: string;
  mime: FloorPlanMime;
  size: number;
  data: string;
}

export interface RoomDraft {
  id: string;
  name: string;
  number: string;
  type: string;
  description: string;
}

export interface FloorDraft {
  id: string;
  number: string;
  name: string;
  description: string;
  plan: FloorPlan | null;
  rooms: RoomDraft[];
}

export interface DevicePlacement {
  deviceId: string;
  floorId: string;
  roomId: string;
  description: string;
}

export interface PanelAssignment extends DevicePlacement {
  reassign: boolean;
}

export interface SensorAssignment extends DevicePlacement {
  panelId: string;
  channel: string;
}

export interface RegistrationDraft {
  ownerMode: "new" | "existing" | "legacy";
  ownerId: string;
  owner: OwnerInformation;
  accountUsername?: string;
  /** @deprecated Kept so older browser registry drafts can still be loaded. */
  accountEmail?: string;
  name: string;
  category: string;
  customCategory: string;
  classification: string;
  phone: string;
  email: string;
  description: string;
  address: RegistryAddress;
  location: Coordinates | null;
  floors: FloorDraft[];
  confirmed: boolean;
}

export interface RegistrationRecord {
  ownerId: string;
  category: string;
  classification: string;
  email: string;
  street: string;
  registeredBy: { name: string; badge: string };
  updatedAt: string;
  commissionedAt: string | null;
  maintenance: boolean;
  legacyHardware?: boolean;
}

export type InstallationStatus =
  | "awaiting-installation"
  | "pending-activation"
  | "active-monitoring"
  | "partially-offline"
  | "offline"
  | "under-maintenance";

export interface RegistryInventory {
  owners: RegisteredOwner[];
  devices: Device[];
}
