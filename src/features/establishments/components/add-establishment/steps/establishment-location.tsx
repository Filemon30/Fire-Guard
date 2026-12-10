import type { RegistrationDraft } from "../../../registration-types";
import type { RegistrationErrors } from "../../../schemas/registration-schema";
import type { RegistrationPatch } from "../../../hooks/use-establishment-registration";
import { mergeGeocodedAddress } from "../../../utils/philippine-address";
import { LocationPicker } from "../../location/location-picker";

export function EstablishmentLocationStep({ draft, errors, patch }: {
  draft: RegistrationDraft; errors: RegistrationErrors; patch: RegistrationPatch;
}) {
  return (
    <LocationPicker location={draft.location} address={draft.address}
      onMove={(location) => patch({ location })} error={errors.location}
      onAddress={(address) => patch((current) => ({ address: mergeGeocodedAddress(current.address, address) }))} />
  );
}
