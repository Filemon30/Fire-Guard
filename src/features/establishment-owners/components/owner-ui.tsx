import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { EmptyState, MiniMetric, SectionCard, StatusBadge } from "@/components/ui/admin-ui";
import type { Tone } from "@/components/ui/tone";
import {
  INSTALLATION_COMPLETION_LABELS,
  INSTALLATION_LABELS,
  LAYOUT_STATUS_LABELS,
} from "@/features/establishments/registration-options";
import type {
  InstallationStatus,
  OwnerAccountStatus,
} from "@/features/establishments/registration-types";
import type {
  EstablishmentLayoutStatus,
  InstallationCompletionStatus,
} from "@/features/establishments/types";
import { formatNumber } from "@/utils/admin-format";
import admin from "@/styles/admin.module.css";
import { ESTABLISHMENT_OWNERS_PATH } from "../navigation";
import styles from "../establishment-owners.module.css";

export function Metrics({ items }: { items: { label: string; value: number; tone?: Tone }[] }) {
  return (
    <div className={styles.metrics}>
      {items.map(({ label, value, tone }) => <MiniMetric key={label} label={label} value={formatNumber(value)} tone={tone} />)}
    </div>
  );
}

export function RecordValues({ items }: { items: { label: string; value: ReactNode; wide?: boolean }[] }) {
  return (
    <dl className={styles.recordValues}>
      {items.map(({ label, value, wide }) => (
        <div key={label} className={wide ? styles.wide : undefined}>
          <dt>{label}</dt>
          <dd>{value || <span className={styles.muted}>Unavailable</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

const monitoringTones: Record<InstallationStatus, Tone> = {
  "active-monitoring": "success",
  "awaiting-installation": "neutral",
  "pending-activation": "info",
  "partially-offline": "warning",
  offline: "offline",
  "under-maintenance": "warning",
};

export function MonitoringBadge({ status }: { status: InstallationStatus }) {
  return <StatusBadge tone={monitoringTones[status]}>{INSTALLATION_LABELS[status]}</StatusBadge>;
}

const installationTones: Record<InstallationCompletionStatus, Tone> = {
  installed: "success",
  "partially-installed": "warning",
  "not-installed": "neutral",
};

export function InstallationStatusBadge({ status }: { status: InstallationCompletionStatus | null }) {
  if (!status) return <span className={styles.muted}>No establishments</span>;
  return (
    <StatusBadge tone={installationTones[status]}>
      {INSTALLATION_COMPLETION_LABELS[status]}
    </StatusBadge>
  );
}

export function AccountStatusBadge({ status }: { status: OwnerAccountStatus | null }) {
  if (!status) return <StatusBadge tone="neutral">No owner account</StatusBadge>;
  return (
    <StatusBadge tone={status === "active" ? "success" : "warning"}>
      {status === "active" ? "Active Account" : "Suspended Account"}
    </StatusBadge>
  );
}

const layoutTones: Record<EstablishmentLayoutStatus, Tone> = {
  "not-configured": "neutral",
  incomplete: "warning",
  configured: "success",
};

export function LayoutStatusBadge({ status }: { status: EstablishmentLayoutStatus }) {
  return <StatusBadge tone={layoutTones[status]}>{LAYOUT_STATUS_LABELS[status]}</StatusBadge>;
}

type IconActionProps = {
  label: string;
  icon: LucideIcon;
  primary?: boolean;
  showLabel?: boolean;
} & (
  { href: string; onClick?: never; expanded?: never } |
  { href?: never; onClick: () => void; expanded?: boolean }
);

export function IconAction({ label, icon: Icon, primary, showLabel, href, onClick, expanded }: IconActionProps) {
  const className = `${primary ? admin.btnPrimary : admin.btnSecondary} ${showLabel ? styles.labeledAction : styles.iconAction}`;
  const content = <><Icon size={16} aria-hidden="true" />{showLabel && <span>{label}</span>}</>;
  return href
    ? <Link href={href} className={className} title={showLabel ? undefined : label} aria-label={label}>{content}</Link>
    : <button type="button" className={className} title={showLabel ? undefined : label} aria-label={label} aria-expanded={expanded} onClick={onClick}>{content}</button>;
}

export function BackToOwners() {
  return <IconAction href={ESTABLISHMENT_OWNERS_PATH} label="Back to Establishment Owners" icon={ArrowLeft} showLabel />;
}

export function OwnerPageMessage({ title, description, back = true }: { title: string; description: string; back?: boolean }) {
  return (
    <SectionCard>
      <EmptyState title={title} description={description} action={back ? <BackToOwners /> : undefined} />
    </SectionCard>
  );
}

export function OwnerDirectorySkeleton({ detail = false }: { detail?: boolean }) {
  return (
    <div className={admin.viewStack} role="status" aria-live="polite">
      <span className={admin.srOnly}>{detail ? "Loading registered establishments" : "Loading establishment owners"}</span>
      <div className={styles.skeletonHeading} aria-hidden="true"><i /><i /></div>
      <div className={styles.metrics} aria-hidden="true">
        {Array.from({ length: detail ? 5 : 4 }, (_, index) => <div className={styles.skeletonMetric} key={index}><i /><i /></div>)}
      </div>
      <div className={styles.skeletonTable} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => <div key={index}><i /><i /><i /><i /></div>)}
      </div>
    </div>
  );
}
