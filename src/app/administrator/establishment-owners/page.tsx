import { Suspense } from "react";
import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { OwnerDirectorySkeleton } from "@/features/establishment-owners/components/owner-ui";
import { EstablishmentOwnersRouteView } from "@/features/establishment-owners/establishment-owners-view";

export const metadata = {
  title: `${MODULE_LABELS.establishments} | Fire Guard`,
  description: MODULE_DESCRIPTIONS.establishments,
};

export default function EstablishmentOwnersPage() {
  return (
    <Suspense fallback={<OwnerDirectorySkeleton />}>
      <EstablishmentOwnersRouteView />
    </Suspense>
  );
}
