"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, UserRound } from "lucide-react";
import { SectionCard } from "@/components/ui/admin-ui";
import { canManageEstablishments } from "@/features/establishments/services/registration-inventory";
import { useAdminConsole } from "@/providers/admin-context";
import { formatNumber, formatPhtDate } from "@/utils/admin-format";
import admin from "@/styles/admin.module.css";
import { AccessRequired } from "./establishment-owners-view";
import {
  AccountStatusBadge,
  BackToOwners,
  IconAction,
  InstallationStatusBadge,
  OwnerPageMessage,
  RecordValues,
} from "./components/owner-ui";
import { EstablishmentTabs } from "./components/registered-establishments/establishment-tabs";
import { EstablishmentRecord } from "./components/registered-establishments/establishment-record";
import { OwnerEstablishmentModal } from "./components/registered-establishments/owner-establishment-modal";
import { getRegisteredEstablishmentsPath, isRegistryIdentifier } from "./navigation";
import { buildOwnerDirectory, summarizeOwner, type OwnerDirectoryRecord } from "./services/owners";
import styles from "./establishment-owners.module.css";

export function RegisteredEstablishmentsView({ ownerId }: { ownerId: string }) {
  const { state, runtime } = useAdminConsole();
  const query = useSearchParams();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const owners = useMemo(() => buildOwnerDirectory(state.owners ?? [], runtime), [state.owners, runtime]);
  if (!canManageEstablishments(state.profile)) return <AccessRequired />;
  const owner = owners.find((record) => record.id === ownerId);
  if (!owner) return <OwnerPageMessage title="Owner not found" description="This owner is unavailable in the local registry." />;
  const totals = summarizeOwner(owner);
  const requested = query.get("establishment");
  const selected = (requested && isRegistryIdentifier(requested)
    ? owner.establishments.find((site) => site.id === requested)
    : undefined) ?? owner.establishments[0];

  return (
    <div className={admin.viewStack}>
      <header>
        <div className={styles.headerTop}>
          <BackToOwners />
        </div>
        <div className={admin.pageHeading}>
          <div className={styles.headingCopy}>
            <span className={admin.pageEyebrow}>Establishment Owners</span>
            <div className={styles.titleRow}>
              <h1>Registered Establishments</h1>
              <IconAction primary showLabel icon={Plus} label="Add New Establishment"
                onClick={() => setAdding(true)} />
            </div>
            <p>View and manage establishments registered under the selected owner.</p>
          </div>
        </div>
      </header>
      <OwnerInformation owner={owner} totals={totals} />
      {selected ? (
        <EstablishmentTabs sites={owner.establishments} selectedId={selected.id}
          onSelect={(id) => {
            if (id !== selected.id) window.history.replaceState(null, "", getRegisteredEstablishmentsPath(owner.id, id));
          }}>
          <EstablishmentRecord key={selected.id} site={selected} />
        </EstablishmentTabs>
      ) : <OwnerPageMessage title="No registered establishments" description="This owner has no establishments linked to their account." back={false} />}
      {adding && <OwnerEstablishmentModal owner={owner}
        onClose={() => setAdding(false)}
        onView={(id) => { setAdding(false); router.replace(getRegisteredEstablishmentsPath(owner.id, id)); }} />}
    </div>
  );
}

function OwnerInformation({ owner, totals }: {
  owner: OwnerDirectoryRecord;
  totals: ReturnType<typeof summarizeOwner>;
}) {
  const initials = owner.name.trim().split(/\s+/).filter(Boolean);
  const avatar = initials.length > 1 ? `${initials[0][0]}${initials.at(-1)?.[0]}` : initials[0]?.[0];
  const stats: [string, number][] = [
    ["Registered Establishments", totals.sites],
    ["Partially Installed", totals.partiallyInstalled],
    ["Not Installed", totals.notInstalled],
    ["Active Monitoring", totals.active],
    ["Control Panels", totals.panels],
    ["Smoke Sensors", totals.detectors],
  ];
  return (
    <SectionCard title="Owner Information" className={styles.expandedCard}>
      <div className={styles.ownerInfoLayout}>
        <div className={styles.ownerInfoMain}>
          <div className={styles.ownerProfile}>
            <div className={styles.avatar} aria-hidden="true">{avatar && owner.name !== "Owner name unavailable" ? avatar.toUpperCase() : <UserRound size={23} />}</div>
            <div className={styles.ownerIdentity}>
              <h3>{owner.name}</h3>
            </div>
          </div>
          <RecordValues items={[
            { label: "Contact Number", value: owner.phone },
            { label: "Email Address", value: owner.email },
            ...(owner.accountUsername ? [{ label: "Username", value: owner.accountUsername }] : []),
            { label: "Account Status", value: <AccountStatusBadge status={owner.accountStatus} /> },
            { label: "Date Registered", value: owner.registeredAt && <><time dateTime={owner.registeredAt}>{formatPhtDate(owner.registeredAt)}</time><small className={styles.note}>First establishment registration</small></> },
            { label: "Registered Establishments", value: String(totals.sites) },
            { label: "Installation Status", value: <InstallationStatusBadge status={totals.installation} /> },
            { label: "Complete Residential Address", value: owner.address, wide: true },
          ]} />
          {owner.accountStatusReason && <p className={styles.note}>Account note: {owner.accountStatusReason}</p>}
          {owner.legacy && <p className={styles.note}>This legacy record uses the contact number saved with the establishment. Editing it creates a registered owner record.</p>}
        </div>
        <dl className={styles.ownerStats} aria-label="Owner summary">
          {stats.map(([label, value]) => (
            <div key={label} className={styles.ownerStat}>
              <dt>{label}</dt>
              <dd>{formatNumber(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </SectionCard>
  );
}
