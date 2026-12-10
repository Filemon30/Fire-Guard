import geography from "../data/philippine-addresses.json";
import type { RegistryAddress } from "../registration-types";

const locations: Record<string, Record<string, string[]>> = geography;
export const provinces = Object.keys(locations);

export function municipalitiesFor(province: string) {
  return Object.hasOwn(locations, province) ? Object.keys(locations[province]) : [];
}

export function barangaysFor(province: string, municipality: string) {
  const municipalities = locations[province];
  return Object.hasOwn(locations, province) && Object.hasOwn(municipalities, municipality)
    ? municipalities[municipality]
    : [];
}

function normalizeName(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase()
    .replace(/^province of\s+/, "").replace(/\s+/g, " ");
}

function normalizeMunicipality(value: string) {
  return normalizeName(value).replace(/^(city|municipality) of\s+/, "").replace(/\s+city$/, "");
}

function normalizeBarangay(value: string) {
  return normalizeName(value).replace(/^barangay\s+/, "");
}

function matchName(values: string[], value: string, normalize = normalizeName) {
  if (values.includes(value)) return value;
  const key = normalize(value);
  return key ? values.find((candidate) => normalize(candidate) === key) : undefined;
}

function matchProvince(value: string) {
  const key = normalizeName(value);
  if (["metro manila", "ncr", "national capital region", "national capital region (ncr)"].includes(key)) {
    return "Metro Manila (NCR)";
  }
  return matchName(provinces, value);
}

export function resolveAddressSelection(address: RegistryAddress) {
  const province = matchProvince(address.province) ?? address.province;
  const city = matchName(municipalitiesFor(province), address.city, normalizeMunicipality) ?? address.city;
  const barangay = matchName(barangaysFor(province, city), address.barangay, normalizeBarangay) ?? address.barangay;
  return { province, city, barangay };
}

export function mergeGeocodedAddress(current: RegistryAddress, suggestion: Partial<RegistryAddress>): RegistryAddress {
  const previous = resolveAddressSelection(current);
  const provinceHint = matchProvince(suggestion.province ?? "");
  const cityHint = suggestion.city?.trim() ?? "";
  const matchCity = (province: string) => matchName(municipalitiesFor(province), cityHint, normalizeMunicipality);
  let province = provinceHint ?? previous.province;
  let city = cityHint ? matchCity(province) ?? "" : previous.province === province ? previous.city : "";

  if (cityHint && !city) {
    const matches = provinces.flatMap((candidate) => {
      const municipality = matchCity(candidate);
      return municipality ? [{ province: candidate, city: municipality }] : [];
    });
    if (matches.length === 1) ({ province, city } = matches[0]);
  }

  const sameMunicipality = province === previous.province && city === previous.city;
  const barangayHint = suggestion.barangay?.trim() ?? "";
  const barangay = barangayHint
    ? matchName(barangaysFor(province, city), barangayHint, normalizeBarangay) ?? ""
    : sameMunicipality ? previous.barangay : "";

  const street = suggestion.street?.trim() || current.street;
  return {
    ...current,
    province, city, barangay, street,
    complete: [street, barangay, city, province].filter(Boolean).join(", "),
  };
}
