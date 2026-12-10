import { useState } from "react";
import { CheckCircle2, ChevronDown, DoorOpen, Layers3, Minus, Plus } from "lucide-react";
import type { Device } from "@/features/control-panels/types";
import {
  MAX_FLOORS,
  MAX_ROOMS_PER_FLOOR,
  MAX_TOTAL_ROOMS,
  ROOM_TYPES,
} from "../../registration-options";
import type { FloorDraft, RegistrationDraft, RoomDraft } from "../../registration-types";
import type { RegistrationErrors } from "../../schemas/registration-schema";
import { newFloor, newRoom } from "../../utils/registration-draft";
import type { RegistrationPatch } from "../../hooks/use-establishment-registration";
import { normalize } from "../../schemas/registration-schema";
import { RegistrationField, RegistrationSelect } from "../add-establishment/registration-fields";
import styles from "../add-establishment/registration.module.css";
import { FloorPlanUpload } from "./floor-plan-upload";
import admin from "@/styles/admin.module.css";

export type ConfirmChange = (message: string, apply: () => void) => void;
const roomOptions = ROOM_TYPES.map((value) => ({ value, label: value }));

function deviceSummary(devices: Device[]) {
  const panels = devices.filter((device) => device.kind === "control-panel").length;
  const sensors = devices.filter(
    (device) => device.kind === "smoke-detector" || device.kind === "heat-detector",
  ).length;
  return { panels, sensors };
}

export function FloorConfiguration({
  draft,
  errors,
  patch,
  confirm,
  onUploadBusy,
  devices = [],
}: {
  draft: RegistrationDraft;
  errors: RegistrationErrors;
  patch: RegistrationPatch;
  confirm: ConfirmChange;
  onUploadBusy: (floorId: string, busy: boolean) => void;
  devices?: Device[];
}) {
  const [blocked, setBlocked] = useState("");
  const totalRooms = draft.floors.reduce((sum, floor) => sum + floor.rooms.length, 0);
  const totalPlans = draft.floors.filter((floor) => floor.plan).length;

  function updateFloor(id: string, change: Partial<FloorDraft>) {
    setBlocked("");
    patch((current) => ({
      floors: current.floors.map((floor) =>
        floor.id === id ? { ...floor, ...change } : floor,
      ),
    }));
  }

  function floorsDevices(floor: FloorDraft) {
    return devices.filter(
      (device) =>
        device.floorId === floor.id ||
        floor.rooms.some((room) => room.id === device.roomId),
    );
  }

  function roomDevices(room: RoomDraft) {
    return devices.filter((device) => device.roomId === room.id);
  }

  function floorCount(count: number) {
    setBlocked("");
    if (!Number.isInteger(count) || count < 0 || count > MAX_FLOORS) return;
    if (count >= draft.floors.length) {
      patch({
        floors: [
          ...draft.floors,
          ...Array.from({ length: count - draft.floors.length }, (_, index) =>
            newFloor(draft.floors.length + index + 1),
          ),
        ],
      });
      return;
    }
    const removed = draft.floors.slice(count);
    const occupied = removed.find((floor) => floorsDevices(floor).length > 0);
    if (occupied) {
      setBlocked(
        `${occupied.name || `Floor ${draft.floors.indexOf(occupied) + 1}`} still has associated control panels or sensors. Resolve those device associations before removing the floor.`,
      );
      return;
    }
    patch({ floors: draft.floors.slice(0, count) });
  }

  function roomCount(floor: FloorDraft, count: number) {
    setBlocked("");
    const max = Math.min(MAX_ROOMS_PER_FLOOR, MAX_TOTAL_ROOMS - totalRooms + floor.rooms.length);
    if (!Number.isInteger(count) || count < 0 || count > max) return;
    if (count >= floor.rooms.length) {
      updateFloor(floor.id, {
        rooms: [
          ...floor.rooms,
          ...Array.from({ length: count - floor.rooms.length }, newRoom),
        ],
      });
      return;
    }
    const removed = floor.rooms.slice(count);
    const occupied = removed.find((room) => roomDevices(room).length > 0);
    if (occupied) {
      setBlocked(
        `${occupied.name || "This room"} still has associated control panels or sensors. Resolve those device associations before removing the room.`,
      );
      return;
    }
    const data = removed.some(
      (room) => room.name || room.number || room.type || room.description,
    );
    const apply = () =>
      updateFloor(floor.id, { rooms: floor.rooms.slice(0, count) });
    if (data) {
      confirm("Remove these monitored rooms?", apply);
    } else {
      apply();
    }
  }

  function updateRoom(floor: FloorDraft, id: string, change: Partial<RoomDraft>) {
    setBlocked("");
    updateFloor(floor.id, {
      rooms: floor.rooms.map((room) => (room.id === id ? { ...room, ...change } : room)),
    });
  }

  return (
    <div className={styles.stack}>
      <section className={styles.section}>
        <div className={styles.sectionTitle}>
          <div>
            <h3>Layout summary</h3>
            <p className={styles.help}>
              Totals are calculated from the floors, rooms, and floor plans below.
            </p>
          </div>
        </div>
        <dl className={styles.stats} data-compact="true">
          <div>
            <dt>Total floors</dt>
            <dd>{draft.floors.length}</dd>
          </div>
          <div>
            <dt>Total rooms or areas</dt>
            <dd>{totalRooms}</dd>
          </div>
          <div>
            <dt>Uploaded floor plans</dt>
            <dd>{totalPlans}</dd>
          </div>
          <div>
            <dt>Layout status</dt>
            <dd>{draft.floors.length ? (Object.keys(errors).length ? "Details needed" : "In progress") : "Not Configured"}</dd>
          </div>
        </dl>
        <p className={styles.notice}>
          The layout is optional. You can register the establishment now with an
          incomplete layout and update it later when authorized floor plans or room
          details become available.
        </p>
      </section>

      <section className={styles.section}>
        <div>
          <h3>Floors and rooms</h3>
          <p className={styles.help}>
            Add each floor, then open it to manage monitored rooms or areas and an
            optional floor plan. Open-plan sites can have floors with no rooms.
          </p>
        </div>
        <div className={styles.countControl}>
          <button
            type="button"
            className={admin.btnSecondary}
            aria-label="Decrease number of floors"
            disabled={draft.floors.length <= 0}
            onClick={() => floorCount(draft.floors.length - 1)}
          >
            <Minus size={16} />
          </button>
          <RegistrationField
            label="Number of floors"
            type="number"
            min={0}
            max={MAX_FLOORS}
            value={draft.floors.length}
            onChange={(event) => floorCount(event.target.valueAsNumber)}
            error={errors.floors}
          />
          <button
            type="button"
            className={admin.btnSecondary}
            aria-label="Increase number of floors"
            disabled={draft.floors.length >= MAX_FLOORS}
            onClick={() => floorCount(draft.floors.length + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
        {blocked && <p className={styles.error} role="alert" data-validation-error>{blocked}</p>}
        {!draft.floors.length && (
          <p className={styles.notice}>
            No floors have been added. The establishment will be registered with a
            Not Configured layout.
          </p>
        )}
        {draft.floors.map((floor, index) => {
          const attached = floorsDevices(floor);
          const summary = deviceSummary(attached);
          return (
            <details
              className={`${styles.details} ${styles.accordion}`}
              key={floor.id}
              open={index === 0 || Boolean(errors[floor.id]) || floor.rooms.some((room) => Boolean(errors[room.id]))}
            >
              <summary>
                <Layers3 size={17} className={styles.accordionIcon} aria-hidden="true" />
                <span className={styles.accordionTitle}>
                  {floor.name || `Floor ${index + 1}`}
                  <small>
                    {floor.rooms.length} rooms or areas · {summary.panels} control panels ·{" "}
                    {summary.sensors} dedicated sensors · {floor.plan ? "Floor plan attached" : "No floor plan"}
                  </small>
                </span>
                <ChevronDown className={styles.chevron} size={16} aria-hidden="true" />
              </summary>
              <div className={styles.expandBody}>
                <div className={styles.grid}>
                  <RegistrationField
                    label="Floor number or level"
                    required
                    value={floor.number}
                    maxLength={40}
                    error={errors[floor.id]}
                    onChange={(event) => updateFloor(floor.id, { number: event.target.value })}
                  />
                  <RegistrationField
                    label="Floor name"
                    required
                    value={floor.name}
                    maxLength={120}
                    error={errors[floor.id]}
                    onChange={(event) => updateFloor(floor.id, { name: event.target.value })}
                  />
                  <RegistrationField
                    label="Number of rooms or monitored areas"
                    type="number"
                    min={0}
                    max={Math.min(MAX_ROOMS_PER_FLOOR, MAX_TOTAL_ROOMS - totalRooms + floor.rooms.length)}
                    value={floor.rooms.length}
                    onChange={(event) => roomCount(floor, event.target.valueAsNumber)}
                  />
                  <RegistrationField
                    label="Floor description (optional)"
                    wide
                    value={floor.description}
                    maxLength={280}
                    onChange={(event) => updateFloor(floor.id, { description: event.target.value })}
                  />
                </div>
                <FloorPlanUpload
                  plan={floor.plan}
                  onChange={(plan) => updateFloor(floor.id, { plan })}
                  onBusy={(busy) => onUploadBusy(floor.id, busy)}
                />
                {floor.rooms.length > 0 && (
                  <div className={styles.roomList}>
                    {floor.rooms.map((room, roomIndex) => {
                      const complete = Boolean(
                        room.name.trim() &&
                          room.number.trim() &&
                          !errors[room.id] &&
                          floor.rooms.filter(
                            (item) => normalize(item.number) === normalize(room.number),
                          ).length === 1,
                      );
                      const roomDeviceSummary = deviceSummary(roomDevices(room));
                      return (
                        <details
                          className={`${styles.details} ${styles.accordion}`}
                          key={room.id}
                          open={roomIndex === 0 || Boolean(errors[room.id])}
                        >
                          <summary>
                            {complete ? (
                              <CheckCircle2 size={16} className={styles.roomComplete} aria-hidden="true" />
                            ) : (
                              <DoorOpen size={16} className={styles.accordionIcon} aria-hidden="true" />
                            )}
                            <span className={styles.accordionTitle}>
                              {room.name || `Monitored room or area ${roomIndex + 1}`}
                              {room.number && ` · ${room.number}`}
                              <small>
                                {complete ? "Complete" : "Details needed"} ·{" "}
                                {roomDeviceSummary.sensors} dedicated sensors ·{" "}
                                {roomDeviceSummary.panels} control panels
                              </small>
                            </span>
                            <ChevronDown className={styles.chevron} size={15} aria-hidden="true" />
                          </summary>
                          <div className={styles.expandBody} data-validation-error={errors[room.id] ? true : undefined}>
                            <div className={styles.grid}>
                              <RegistrationField
                                label="Room or area name"
                                required
                                value={room.name}
                                maxLength={120}
                                onChange={(event) => updateRoom(floor, room.id, { name: event.target.value })}
                              />
                              <RegistrationField
                                label="Room number or identifier"
                                required
                                value={room.number}
                                maxLength={40}
                                onChange={(event) => updateRoom(floor, room.id, { number: event.target.value })}
                              />
                              <RegistrationSelect
                                label="Room type or purpose (optional)"
                                value={room.type}
                                options={roomOptions}
                                placeholder="Select a room type"
                                onChange={(type) => updateRoom(floor, room.id, { type })}
                              />
                              <RegistrationField label="Assigned floor" value={floor.name} readOnly />
                              <RegistrationField
                                label="Room description (optional)"
                                wide
                                value={room.description}
                                maxLength={280}
                                onChange={(event) => updateRoom(floor, room.id, { description: event.target.value })}
                              />
                            </div>
                            {errors[room.id] && (
                              <p className={styles.error} role="alert">{errors[room.id]}</p>
                            )}
                          </div>
                        </details>
                      );
                    })}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
