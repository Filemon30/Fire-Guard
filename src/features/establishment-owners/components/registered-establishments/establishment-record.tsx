import { useMemo } from "react";
import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import { SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import { MODULE_PATHS } from "@/config/admin-navigation";
import { validCoordinates } from "@/features/establishments/schemas/registration-schema";
import type { EstablishmentRuntime } from "@/features/establishments/types";
import { RegistryMonitoringControls } from "@/features/establishments/components/registry-monitoring-controls";
import { useAdminConsole } from "@/providers/admin-context";
import { formatPhtDateTime } from "@/utils/admin-format";
import {
  IconAction,
  InstallationStatusBadge,
  Metrics,
  MonitoringBadge,
  RecordValues,
} from "../owner-ui";
import { getEstablishmentDetails } from "../../services/establishment-details";
import { EstablishmentEquipment } from "./establishment-equipment";
import { FloorInventory } from "./floor-inventory";
import { IncidentBadge, IncidentHistory } from "./incident-history";
import styles from "../../establishment-owners.module.css";

const LocationMap = dynamic(() => import("./location-map").then((module) => module.LocationMap), {
  ssr: false,
  loading: () => <div className={styles.locationMap}><p className={styles.mapMessage} role="status">Preparing establishment map…</p></div>,
});

export function EstablishmentRecord({ site }: { site: EstablishmentRuntime }) {
  const { state, actions } = useAdminConsole();
  const details = useMemo(() => getEstablishmentDetails(site, state.devices, state.incidents), [site, state.devices, state.incidents]);
  const { currentIncident } = details;
  const address = [site.address, ...[site.barangay, site.city, site.province].filter((part) =>
    part && !site.address.toLowerCase().includes(part.toLowerCase()),
  )].filter(Boolean).join(", ");
  const mapHref = `${MODULE_PATHS["live-monitoring"]}?${new URLSearchParams({ establishment: site.id })}`;
  const canShowMap = validCoordinates(site);
  return (
    <>
      <div className={styles.overviewGrid}>
        <SectionCard title="Establishment Overview" className={styles.expandedCard}>
          <div className={styles.siteTitle}>
            <h3>{site.name}</h3>
            <div className={styles.badges}>
              <InstallationStatusBadge status={site.installationState} />
              <MonitoringBadge status={site.installationStatus} />
              {currentIncident ? <IncidentBadge incident={currentIncident} /> : <StatusBadge tone="neutral">No Active Incident</StatusBadge>}
            </div>
          </div>
          <RecordValues items={[
            { label: "Establishment ID", value: <span className={styles.reference}>{site.id}</span> },
            { label: "Establishment Type", value: site.registration?.category ?? site.type },
            { label: "Business Classification", value: site.registration?.classification ?? site.type },
            { label: "Contact Number", value: site.contactNumber },
            { label: "Email Address", value: site.registration?.email },
            { label: "Establishment Description", value: site.description, wide: true },
            { label: "Date Registered", value: <time dateTime={site.registeredAt}>{formatPhtDateTime(site.registeredAt)}</time> },
            { label: "Layout Last Updated", value: site.layoutUpdatedAt
              ? <time dateTime={site.layoutUpdatedAt}>{formatPhtDateTime(site.layoutUpdatedAt)}</time>
              : null },
            { label: "Installation Status", value: <InstallationStatusBadge status={site.installationState} /> },
            { label: "Control Panel Health", value: <MonitoringBadge status={site.installationStatus} /> },
            { label: "Complete Establishment Address", value: address, wide: true },
          ]} />
          <div className={styles.recordActions}>
            {currentIncident && <IconAction icon={ArrowUpRight} label="View Current Incident" onClick={() => actions.onOpenIncident(currentIncident.id)} />}
            <RegistryMonitoringControls establishment={site} iconOnlyClassName={styles.iconAction} allowMaintenanceStart={false} />
          </div>
          <p className={styles.note}>
            Control panel and sensor registration records are read-only in this
            administrator console. Device registration, pairing, and reassignment are
            reserved for the future Establishment Owner account.
          </p>
        </SectionCard>
        <SectionCard title="Establishment Location" className={styles.expandedCard}>
          {canShowMap ? <LocationMap latitude={site.latitude} longitude={site.longitude} name={site.name} /> :
            <p className={styles.muted}>Location coordinates are unavailable.</p>}
          <RecordValues items={[
            { label: "Address", value: address, wide: true },
            { label: "Latitude", value: canShowMap ? site.latitude.toFixed(6) : null },
            { label: "Longitude", value: canShowMap ? site.longitude.toFixed(6) : null },
          ]} />
          <div className={styles.mapLink}><IconAction href={mapHref} icon={ArrowUpRight} label="View in Live Monitoring & Map" showLabel /></div>
        </SectionCard>
      </div>
      <section className={styles.building} aria-labelledby="owner-building-overview">
        <h2 id="owner-building-overview">Building Overview</h2>
        <Metrics items={[
          { label: "Total Floors", value: site.floors.length },
          { label: "Total Monitored Rooms", value: details.rooms },
          { label: "Control Panels", value: details.panels.length },
          { label: "Smoke Sensors", value: details.detectors.length },
          { label: "Online Devices", value: details.online, tone: "success" },
          { label: "Offline Devices", value: details.offline, tone: details.offline ? "warning" : "neutral" },
        ]} />
      </section>
      <div className={styles.recordColumns}>
        <FloorInventory floors={site.floors} details={details} installationStatus={site.installationStatus} />
        <EstablishmentEquipment details={details} />
      </div>
      <IncidentHistory history={details.history} onOpen={actions.onOpenIncident} />
    </>
  );
}
