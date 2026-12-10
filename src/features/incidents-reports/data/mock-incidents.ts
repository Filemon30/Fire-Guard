import type { Establishment } from "@/features/establishments/types";
import type {
  DetectorType,
  Incident,
  IncidentOutcome,
  IncidentStatus,
} from "@/features/incidents-reports/types";
import { addMinutes, makePhtDate, phtParts } from "@/utils/admin-format";

type ActiveSpec = {
  id: string;
  establishmentId: string;
  floorLevel: number;
  roomIndex: number;
  detectorType: DetectorType;
  detectedMinutesAgo: number;
  status: IncidentStatus;
  outcome: IncidentOutcome;
  severity: Incident["severity"];
  responderIds: string[];
  sprinklerActivated: boolean;
  notes: string;
};

const ACTIVE_SPECS: ActiveSpec[] = [
  {
    id: "inc-active-1",
    establishmentId: "est-mailag-market",
    floorLevel: 1,
    roomIndex: 0,
    detectorType: "smoke",
    detectedMinutesAgo: 6,
    status: "pending-verification",
    outcome: "pending",
    severity: "moderate",
    responderIds: [],
    sprinklerActivated: false,
    notes:
      "Smoke detector activation received. Awaiting establishment owner verification before BFP dispatch.",
  },
  {
    id: "inc-active-2",
    establishmentId: "est-poblacion-central",
    floorLevel: 2,
    roomIndex: 1,
    detectorType: "smoke",
    detectedMinutesAgo: 15,
    status: "acknowledged",
    outcome: "confirmed",
    severity: "high",
    responderIds: [],
    sprinklerActivated: false,
    notes:
      "Activation acknowledged by the administrator. Responder assignment is pending.",
  },
  {
    id: "inc-active-3",
    establishmentId: "est-batangan-riverside",
    floorLevel: 2,
    roomIndex: 2,
    detectorType: "heat",
    detectedMinutesAgo: 31,
    status: "responding",
    outcome: "confirmed",
    severity: "high",
    responderIds: ["resp-03", "resp-04"],
    sprinklerActivated: true,
    notes:
      "Heat detector activation verified in a utility area. Two responders are en route.",
  },
  {
    id: "inc-active-4",
    establishmentId: "est-lumbo-highlands",
    floorLevel: 3,
    roomIndex: 0,
    detectorType: "smoke",
    detectedMinutesAgo: 48,
    status: "on-scene",
    outcome: "confirmed",
    severity: "critical",
    responderIds: ["resp-05", "resp-06"],
    sprinklerActivated: true,
    notes:
      "Responders are on scene and coordinating with building staff. No remote alarm controls are exposed.",
  },
  {
    id: "inc-active-5",
    establishmentId: "est-poblacion-heritage",
    floorLevel: 2,
    roomIndex: 1,
    detectorType: "smoke",
    detectedMinutesAgo: 9,
    status: "dispatched",
    outcome: "confirmed",
    severity: "high",
    responderIds: ["resp-01", "resp-02"],
    sprinklerActivated: false,
    notes:
      "Smoke detector activation verified at Poblacion Heritage Hotel. Responders have been dispatched and arrival is pending.",
  },
  {
    id: "inc-active-6",
    establishmentId: "est-sugod-citymall",
    floorLevel: 1,
    roomIndex: 0,
    detectorType: "smoke",
    detectedMinutesAgo: 21,
    status: "confirmed",
    outcome: "confirmed",
    severity: "critical",
    responderIds: [],
    sprinklerActivated: false,
    notes:
      "Confirmed active fire at Sugod City Mall ground floor. Responders have not yet been dispatched.",
  },
  {
    id: "inc-active-7",
    establishmentId: "est-bagontaas-agro",
    floorLevel: 2,
    roomIndex: 2,
    detectorType: "heat",
    detectedMinutesAgo: 38,
    status: "responding",
    outcome: "confirmed",
    severity: "moderate",
    responderIds: [],
    sprinklerActivated: false,
    notes:
      "Heat detector activation verified at Bagontaas Agro-Industrial. Responders are en route.",
  },
];

const MONTH_PLAN_CURRENT: Array<{ confirmed: number; falseAlarms: number; cancelled: number }> = [
  { confirmed: 17, falseAlarms: 6, cancelled: 0 },
  { confirmed: 15, falseAlarms: 5, cancelled: 0 },
  { confirmed: 19, falseAlarms: 7, cancelled: 0 },
  { confirmed: 22, falseAlarms: 8, cancelled: 0 },
  { confirmed: 21, falseAlarms: 7, cancelled: 0 },
  { confirmed: 26, falseAlarms: 9, cancelled: 0 },
  { confirmed: 23, falseAlarms: 8, cancelled: 0 },
  { confirmed: 28, falseAlarms: 10, cancelled: 0 },
  { confirmed: 22, falseAlarms: 7, cancelled: 1 },
  { confirmed: 25, falseAlarms: 9, cancelled: 0 },
  { confirmed: 24, falseAlarms: 8, cancelled: 0 },
  { confirmed: 6, falseAlarms: 3, cancelled: 0 },
];

const MONTH_PLAN_PREVIOUS: Array<{ confirmed: number; falseAlarms: number; cancelled: number }> = [
  { confirmed: 17, falseAlarms: 3, cancelled: 0 },
  { confirmed: 15, falseAlarms: 4, cancelled: 0 },
  { confirmed: 20, falseAlarms: 6, cancelled: 1 },
  { confirmed: 22, falseAlarms: 7, cancelled: 0 },
  { confirmed: 19, falseAlarms: 5, cancelled: 0 },
  { confirmed: 24, falseAlarms: 8, cancelled: 0 },
  { confirmed: 21, falseAlarms: 6, cancelled: 0 },
  { confirmed: 26, falseAlarms: 9, cancelled: 0 },
  { confirmed: 18, falseAlarms: 5, cancelled: 0 },
  { confirmed: 23, falseAlarms: 7, cancelled: 0 },
  { confirmed: 20, falseAlarms: 6, cancelled: 0 },
  { confirmed: 16, falseAlarms: 5, cancelled: 0 },
];

const DISPATCH_MINUTES = [2.4, 2.2, 2.6, 2.1, 2.3, 1.9, 2.0, 1.8, 2.2, 1.9, 1.7, 2.0];
const TRAVEL_MINUTES = [8.4, 9.1, 8.8, 7.9, 8.2, 7.4, 7.8, 7.1, 7.6, 6.8, 6.5, 8.4];

const HISTORICAL_RESPONDER_IDS = ["resp-01", "resp-02", "resp-07", "resp-08"];

export function detectorIdFor(
  establishmentId: string,
  detectorType: DetectorType,
  floorLevel: number,
) {
  return detectorType === "heat"
    ? `${establishmentId}-heat`
    : `${establishmentId}-floor-${floorLevel}-smoke`;
}

function findEstablishment(establishments: Establishment[], id: string) {
  return establishments.find((item) => item.id === id) ?? establishments[0];
}

function activeIncidents(anchor: Date, establishments: Establishment[]): Incident[] {
  let sequence = 0;
  return ACTIVE_SPECS.map((spec) => {
    const establishment = findEstablishment(establishments, spec.establishmentId);
    const floor = establishment.floors.find((item) => item.level === spec.floorLevel) ??
      establishment.floors[0];
    const room = floor.rooms[spec.roomIndex] ?? floor.rooms[0];
    const detectedAt = new Date(anchor.getTime() - spec.detectedMinutesAgo * 60_000);
    const detectorId = detectorIdFor(spec.establishmentId, spec.detectorType, spec.floorLevel);
    sequence += 1;
    const verifiedAt =
      spec.outcome === "pending"
        ? null
        : addMinutes(detectedAt, spec.status === "acknowledged" ? 2 : 3).toISOString();
    const dispatchAt =
      spec.status === "dispatched" || spec.status === "responding" || spec.status === "on-scene"
        ? addMinutes(verifiedAt ?? detectedAt, spec.status === "responding" ? 2.2 : 2.1).toISOString()
        : null;
    const arrivalAt =
      spec.status === "on-scene" && dispatchAt
        ? addMinutes(dispatchAt, 7.4).toISOString()
        : null;
    return {
      id: spec.id,
      reference: `FG-${phtParts(anchor).year}-${String(900 + sequence).padStart(4, "0")}`,
      establishmentId: establishment.id,
      establishmentName: establishment.name,
      address: `${establishment.address}, ${establishment.barangay}`,
      barangay: establishment.barangay,
      floor: floor.label,
      room: room.number,
      zone: room.zone,
      detectorId,
      detectorType: spec.detectorType,
      detectorLabel:
        spec.detectorType === "heat"
          ? "Heat detector · Utility room"
          : `Smoke detector · ${floor.label}`,
      detectedAt: detectedAt.toISOString(),
      acknowledgedAt:
        spec.status === "pending-verification"
          ? null
          : addMinutes(detectedAt, 1).toISOString(),
      verifiedAt,
      dispatchAt,
      arrivalAt,
      controlledAt: null,
      resolvedAt: null,
      status: spec.status,
      outcome: spec.outcome,
      severity: spec.severity,
      assignedResponderIds: spec.responderIds,
      sprinklerActivated: spec.sprinklerActivated,
      notes: spec.notes,
    };
  });
}

function makeHistoricalDetectedAt(
  year: number,
  monthIndex: number,
  index: number,
  maxDay: number,
) {
  const day = ((index * 7 + 3) % Math.max(1, maxDay)) + 1;
  const hour = 6 + ((index * 5) % 16);
  const minute = (index * 13) % 60;
  return makePhtDate(year, monthIndex, day, hour, minute);
}

function buildCompletedIncident({
  year,
  monthIndex,
  index,
  outcome,
  establishments,
  sequence,
}: {
  year: number;
  monthIndex: number;
  index: number;
  outcome: "confirmed" | "false-alarm" | "cancelled";
  establishments: Establishment[];
  sequence: number;
}): Incident {
  const { month, day } = phtParts(new Date());
  const maxDay =
    year === phtParts(new Date()).year && monthIndex === month
      ? Math.max(1, Math.min(27, day - 1))
      : 27;
  const detectedAt = makeHistoricalDetectedAt(year, monthIndex, index, maxDay);
  const establishment = establishments[index % establishments.length];
  const floor = establishment.floors[index % establishment.floors.length];
  const room = floor.rooms[index % floor.rooms.length];
  const detectorType: DetectorType = index % 5 === 0 ? "heat" : "smoke";
  const detectorId = detectorIdFor(establishment.id, detectorType, floor.level);
  const dispatchBase = (DISPATCH_MINUTES[monthIndex] ?? 2.2) + (index % 5) * 0.12;
  const travelBase = (TRAVEL_MINUTES[monthIndex] ?? 8.1) + (index % 4) * 0.34;
  const verifiedAt = addMinutes(detectedAt, 1.4 + (index % 3) * 0.4);
  const dispatchAt = addMinutes(verifiedAt, dispatchBase);
  const arrivalAt = addMinutes(dispatchAt, travelBase);
  const resolvedAt = addMinutes(arrivalAt, 22 + (index % 7) * 6);
  const isResolved = outcome === "confirmed";
  return {
    id: `inc-${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(index + 1).padStart(3, "0")}`,
    reference: `FG-${year}-${String(sequence).padStart(4, "0")}`,
    establishmentId: establishment.id,
    establishmentName: establishment.name,
    address: `${establishment.address}, ${establishment.barangay}`,
    barangay: establishment.barangay,
    floor: floor.label,
    room: room.number,
    zone: room.zone,
    detectorId,
    detectorType,
    detectorLabel:
      detectorType === "heat"
        ? "Heat detector · Utility room"
        : `Smoke detector · ${floor.label}`,
    detectedAt: detectedAt.toISOString(),
    acknowledgedAt: outcome === "cancelled" ? null : addMinutes(detectedAt, 1).toISOString(),
    verifiedAt: outcome === "cancelled" ? null : verifiedAt.toISOString(),
    dispatchAt: isResolved ? dispatchAt.toISOString() : null,
    arrivalAt: isResolved ? arrivalAt.toISOString() : null,
    controlledAt: isResolved ? addMinutes(arrivalAt, 13).toISOString() : null,
    resolvedAt: isResolved ? resolvedAt.toISOString() : outcome === "false-alarm" ? resolvedAt.toISOString() : null,
    status: outcome === "confirmed" ? "resolved" : outcome,
    outcome,
    severity: index % 9 === 0 ? "critical" : index % 4 === 0 ? "high" : "moderate",
    assignedResponderIds: isResolved
      ? [
          HISTORICAL_RESPONDER_IDS[index % HISTORICAL_RESPONDER_IDS.length],
          HISTORICAL_RESPONDER_IDS[(index + 1) % HISTORICAL_RESPONDER_IDS.length],
        ]
      : [],
    sprinklerActivated: isResolved && index % 11 === 0,
    notes:
      outcome === "confirmed"
        ? "Incident verified and resolved by the responding team."
        : outcome === "false-alarm"
          ? "Activation verified as a false alarm after on-site inspection."
          : "Alert withdrawn before dispatch after local verification.",
  };
}

export const ACTIVE_INCIDENT_DETECTOR_IDS = ACTIVE_SPECS.map((spec) =>
  detectorIdFor(spec.establishmentId, spec.detectorType, spec.floorLevel),
);

export function createMockIncidents(
  anchor: Date,
  establishments: Establishment[],
): Incident[] {
  const current = phtParts(anchor);
  const records: Incident[] = [];
  const sequences = new Map<number, number>();
  // Establishments without a configured layout do not receive historical
  // incident records because they have no monitored rooms.
  const historicalSites = establishments.filter((establishment) => establishment.floors.length > 0);
  const nextSequence = (year: number) => {
    const value = (sequences.get(year) ?? 0) + 1;
    sequences.set(year, value);
    return value;
  };

  for (const year of [current.year - 1, current.year]) {
    const plan = year === current.year ? MONTH_PLAN_CURRENT : MONTH_PLAN_PREVIOUS;
    const lastMonth = year === current.year ? current.month : 11;
    for (let monthIndex = 0; monthIndex <= lastMonth; monthIndex += 1) {
      const isCurrent = year === current.year && monthIndex === current.month;
      const monthPlan = plan[monthIndex] ?? { confirmed: 0, falseAlarms: 0, cancelled: 0 };
      const confirmedCount = isCurrent ? 3 : monthPlan.confirmed;
      const falseCount = isCurrent ? 3 : monthPlan.falseAlarms;
      const cancelledCount = isCurrent ? 0 : monthPlan.cancelled;
      let index = 0;
      for (let i = 0; i < confirmedCount; i += 1) {
        records.push({
          ...buildCompletedIncident({
            year,
            monthIndex,
            index: index + monthIndex * 31,
            outcome: "confirmed",
            establishments: historicalSites,
            sequence: nextSequence(year),
          }),
        });
        index += 1;
      }
      for (let i = 0; i < falseCount; i += 1) {
        records.push({
          ...buildCompletedIncident({
            year,
            monthIndex,
            index: index + monthIndex * 31 + 11,
            outcome: "false-alarm",
            establishments: historicalSites,
            sequence: nextSequence(year),
          }),
        });
        index += 1;
      }
      for (let i = 0; i < cancelledCount; i += 1) {
        records.push({
          ...buildCompletedIncident({
            year,
            monthIndex,
            index: index + monthIndex * 31 + 23,
            outcome: "cancelled",
            establishments: historicalSites,
            sequence: nextSequence(year),
          }),
        });
        index += 1;
      }
    }
  }

  const active = activeIncidents(anchor, establishments).map((incident) => {
    const year = phtParts(incident.detectedAt).year;
    return {
      ...incident,
      reference: `FG-${year}-${String(nextSequence(year)).padStart(4, "0")}`,
    };
  });

  return [...active, ...records].sort(
    (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime(),
  );
}

// Keeps the mock module's public surface explicit for future API adapters.
export type MockIncidentRecord = Incident;
