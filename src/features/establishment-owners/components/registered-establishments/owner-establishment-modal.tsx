import { AddEstablishmentModal } from "@/features/establishments/components/add-establishment/add-establishment-modal";
import type { OwnerDirectoryRecord } from "../../services/owners";

/**
 * Reuses the shared establishment registration flow so the owner is
 * preselected and owner/account details are not created again.
 */
export function OwnerEstablishmentModal({ owner, onClose, onView }: {
  owner: OwnerDirectoryRecord; onClose: () => void; onView: (id: string) => void;
}) {
  return (
    <AddEstablishmentModal
      ownerId={owner.id}
      title="Add New Establishment"
      onExit={onClose}
      onView={onView}
      onReturn={onClose}
    />
  );
}
