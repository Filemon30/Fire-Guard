import type { InstallationStatus } from "./registration-types";
import type {
  EstablishmentLayoutStatus,
  InstallationCompletionStatus,
} from "./types";

export const registrationStep = {
  owner: 0,
  establishment: 1,
  layout: 2,
  location: 3,
  account: 4,
  confirmation: 5,
} as const;

export const ESTABLISHMENT_CATEGORIES = [
  "Hospital", "School", "College or University", "Hotel", "Restaurant", "Commercial Building",
  "Office Building", "Residential Building", "Boarding House", "Shopping Center", "Warehouse",
  "Manufacturing Facility", "Government Building", "Other",
];

export const BUSINESS_CLASSIFICATIONS = [
  "Commercial", "Residential", "Industrial", "Institutional", "Hospitality", "Public", "Other",
];

export const ROOM_TYPES = [
  "Kitchen", "Electrical Room", "Storage Room", "Office", "Reception Area", "Server Room",
  "Bedroom", "Conference Room", "Hallway", "Laboratory", "Hospital Ward", "Pharmacy",
  "Emergency Room", "Utility Room", "Other",
];

export const INSTALLATION_LABELS: Record<InstallationStatus, string> = {
  "awaiting-installation": "Awaiting Device Installation",
  "pending-activation": "Pending Activation",
  "active-monitoring": "Active Monitoring",
  "partially-offline": "Partially Offline",
  offline: "Offline",
  "under-maintenance": "Under Maintenance",
};

export const INSTALLATION_COMPLETION_LABELS: Record<InstallationCompletionStatus, string> = {
  installed: "Installed",
  "partially-installed": "Partially Installed",
  "not-installed": "Not Installed",
};

export const LAYOUT_STATUS_LABELS: Record<EstablishmentLayoutStatus, string> = {
  "not-configured": "Not Configured",
  incomplete: "Incomplete",
  configured: "Configured",
};

export const MAX_FLOORS = 50;
export const MAX_ROOMS_PER_FLOOR = 50;
export const MAX_TOTAL_ROOMS = 250;
export const MAX_PLAN_BYTES = 1024 * 1024;
export const MAX_REGISTRY_PLAN_BYTES = 2 * 1024 * 1024;

export const INSTALLATION_RECORD_NOTE =
  "Installation progress is recorded from mock installation records. It is independent of device registration, connectivity, and operational status.";
