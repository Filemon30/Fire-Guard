"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { PageHeading } from "@/components/ui/admin-ui";
import { AddEstablishmentModal } from "@/features/establishments/components/add-establishment/add-establishment-modal";
import { canManageEstablishments } from "@/features/establishments/services/registration-inventory";
import { useAdminConsole } from "@/providers/admin-context";
import admin from "@/styles/admin.module.css";
import { IconAction, Metrics, OwnerDirectorySkeleton, OwnerPageMessage } from "./components/owner-ui";
import { OwnersTable } from "./components/owners/owners-table";
import { getEstablishmentRecordPath, getRegisteredEstablishmentsPath, isRegistryIdentifier } from "./navigation";
import { buildOwnerDirectory } from "./services/owners";

export function EstablishmentOwnersRouteView() {
  const { state } = useAdminConsole();
  const legacyId = useSearchParams().get("view");
  if (!canManageEstablishments(state.profile)) return <AccessRequired />;
  return legacyId === null ? <EstablishmentOwnersView /> : <LegacyEstablishmentLink id={legacyId} />;
}

function LegacyEstablishmentLink({ id }: { id: string }) {
  const { state, runtime } = useAdminConsole();
  const router = useRouter();
  const owner = isRegistryIdentifier(id)
    ? buildOwnerDirectory(state.owners ?? [], runtime).find((item) => item.establishments.some((site) => site.id === id))
    : undefined;
  const destination = owner && getRegisteredEstablishmentsPath(owner.id, id);
  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);
  return destination ? <OwnerDirectorySkeleton detail /> :
    <OwnerPageMessage title="Establishment unavailable" description="This establishment could not be found in the local registry." />;
}

export function AccessRequired() {
  return <OwnerPageMessage title="BFP administrator access required" description="Owner records are restricted to authorized Fire Guard administrators." back={false} />;
}

export function EstablishmentOwnersView() {
  const { state, runtime } = useAdminConsole();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const owners = useMemo(() => buildOwnerDirectory(state.owners ?? [], runtime), [state.owners, runtime]);
  const totals = useMemo(() => {
    const sites = owners.flatMap((owner) => owner.establishments);
    return {
      sites: sites.length,
      partiallyInstalled: sites.filter((site) => site.installationState === "partially-installed").length,
      notInstalled: sites.filter((site) => site.installationState === "not-installed").length,
    };
  }, [owners]);
  if (!canManageEstablishments(state.profile)) return <AccessRequired />;
  return (
    <div className={admin.viewStack}>
      <PageHeading eyebrow="Registry" title="Establishment Owners"
        description="Manage establishment owners, their account status, registered establishments, layouts, and installation records."
        actions={<IconAction icon={Plus} label="Add Establishment Owner" primary showLabel onClick={() => setAdding(true)} />} />
      <Metrics items={[
        { label: "Total Establishment Owners", value: owners.length },
        { label: "Registered Establishments", value: totals.sites },
        { label: "Partially Installed", value: totals.partiallyInstalled, tone: totals.partiallyInstalled ? "warning" : "neutral" },
        { label: "Not Installed", value: totals.notInstalled, tone: "neutral" },
      ]} />
      <OwnersTable owners={owners} />
      {adding && <AddEstablishmentModal title="Add New Establishment Owner"
        onExit={() => setAdding(false)}
        onView={(id) => { setAdding(false); router.push(getEstablishmentRecordPath(id)); }}
        onReturn={() => setAdding(false)} />}
    </div>
  );
}
