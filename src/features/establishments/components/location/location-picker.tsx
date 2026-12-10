import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, LoaderCircle, MapPin, RotateCcw, Search } from "lucide-react";
import { useAdminConsole } from "@/providers/admin-context";
import type { Coordinates, RegistryAddress } from "../../registration-types";
import { hasAddressProvider, reverseEstablishmentAddress, searchEstablishmentAddress, type GeocodedLocation } from "../../services/geocoding";
import { normalize, validCoordinates } from "../../schemas/registration-schema";
import { RegistrationField } from "../add-establishment/registration-fields";
import styles from "../add-establishment/registration.module.css";
import admin from "@/styles/admin.module.css";

export const LocationMap = dynamic(() => import("./registration-map").then((module) => module.RegistrationMap), {
  ssr: false, loading: () => <div className={styles.map}><div className={styles.mapLoading} role="status">
    <span><LoaderCircle size={17} className={styles.spin} /> Loading map…</span>
  </div></div>,
});

export function LocationPicker({ location, address, onMove, onAddress, error }: {
  location: Coordinates | null; address: RegistryAddress;
  onMove: (point: Coordinates | null) => void; onAddress: (address: Partial<RegistryAddress>) => void; error?: string;
}) {
  const { state } = useAdminConsole();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [reverseLoading, setReverseLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [addressMessage, setAddressMessage] = useState("");
  const [suggestion, setSuggestion] = useState<GeocodedLocation>();
  const [center, setCenter] = useState<Coordinates | null>();
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const request = useRef<AbortController | null>(null);
  const reverse = useRef<AbortController | null>(null);
  const latest = useRef({ address, onAddress });
  const automatic = useRef("");
  useEffect(() => { latest.current = { address, onAddress }; }, [address, onAddress]);
  useEffect(() => () => {
    request.current?.abort();
    reverse.current?.abort();
  }, []);

  function mergeAddress(result: GeocodedLocation, force = false) {
    setSuggestion(result);
    if (force || !latest.current.address.complete || latest.current.address.complete === automatic.current) {
      latest.current.onAddress(result.address);
      automatic.current = result.address.complete ?? "";
    }
  }

  async function search() {
    if (query.trim().length < 3) { setSearchMessage("Enter at least three characters."); return; }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setSearching(true);
    setSearchMessage("");
    setResults([]);
    const term = normalize(query);
    const local = state.establishments.filter((item) =>
      normalize(`${item.name} ${item.address} ${item.barangay}`).includes(term),
    ).slice(0, 5).map((item) => ({
      latitude: item.latitude, longitude: item.longitude, label: `${item.name} · ${item.address}`,
      address: { complete: item.address, city: item.city, province: item.province, barangay: item.barangay, street: item.registration?.street },
    }));
    try {
      const remote = await searchEstablishmentAddress(query.trim(), controller.signal);
      if (controller.signal.aborted) return;
      setResults([...local, ...remote]);
      if (!local.length && !remote.length) setSearchMessage("No matching locations. Place a pin on the map or use coordinates.");
    } catch {
      if (!controller.signal.aborted) {
        setResults(local);
        setSearchMessage("Online address search is unavailable. You can still place the pin manually.");
      }
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  async function pick(point: Coordinates, recenter = false) {
    if (!validCoordinates(point)) return;
    onMove(point);
    if (recenter) setCenter(point);
    reverse.current?.abort();
    setSuggestion(undefined);
    setAddressMessage("");
    if (!hasAddressProvider) return;
    const controller = new AbortController();
    reverse.current = controller;
    setReverseLoading(true);
    try {
      const match = await reverseEstablishmentAddress(point, controller.signal);
      if (controller.signal.aborted) return;
      if (match) mergeAddress(match);
      else setAddressMessage("No nearby address was returned. The selected coordinates will still be saved.");
    } catch {
      if (!controller.signal.aborted) setAddressMessage("Reverse geocoding is unavailable. The selected coordinates will still be saved.");
    } finally {
      if (!controller.signal.aborted) setReverseLoading(false);
    }
  }

  function resetLocation() {
    request.current?.abort();
    reverse.current?.abort();
    setSearching(false);
    setReverseLoading(false);
    setResults([]);
    setQuery("");
    setSearchMessage("");
    setAddressMessage("");
    setSuggestion(undefined);
    setLatitude("");
    setLongitude("");
    setCenter(null);
    onMove(null);
  }

  return (
    <section className={`${styles.stack} ${styles.locationPanel}`}>
      <div className={styles.sectionTitle}>
        <h3>Map and coordinates</h3>
        <button type="button" className={admin.btnSmall} onClick={resetLocation}><RotateCcw size={13} /> Reset location</button>
      </div>
      <p className={styles.help}>Choose a search result or place the pin on the map.</p>
      {!hasAddressProvider && <p className={styles.help}>Search is limited to the local registry. Use the map to place the establishment location.</p>}
      <div className={styles.toolbar}>
        <input className={styles.input} type="search" aria-label="Search for an establishment or address" placeholder="Search places or addresses" value={query}
          onChange={(event) => setQuery(event.target.value)} maxLength={200}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search(); } }} />
        <button type="button" className={admin.btnSecondary} onClick={() => void search()} disabled={searching}>
          <Search size={13} /> {searching ? "Searching…" : "Search"}
        </button>
      </div>
      {searchMessage && <p className={styles.help} role="status">{searchMessage}</p>}
      {results.length > 0 && <div className={styles.results} aria-label="Location results">
        {results.map((result, index) => (
          <button key={`${result.label}-${index}`} type="button" className={admin.btnSmall} onClick={() => {
            reverse.current?.abort();
            setReverseLoading(false);
            setAddressMessage("");
            onMove({ latitude: result.latitude, longitude: result.longitude });
            setCenter(result);
            mergeAddress(result, true);
            setResults([]);
          }}><MapPin size={13} /> {result.label}</button>
        ))}
      </div>}
      <LocationMap value={location} center={center} onMove={(point) => {
        reverse.current?.abort();
        setReverseLoading(false);
        setSuggestion(undefined);
        onMove(point);
      }} onSelect={(point) => void pick(point)} />
      <div className={styles.locationInfo}>
        <span className={styles.locationState} data-selected={Boolean(location)} role="status">
          {location ? <CheckCircle2 size={14} /> : <MapPin size={14} />}
          {location ? "Location selected" : "Location required"}
        </span>
        <div className={styles.locationAddress}>
          <span>Selected address</span>
          <strong>{location ? suggestion?.label || address.complete || "Address pending" : "—"}</strong>
        </div>
        <div className={styles.grid}>
          <RegistrationField label="Latitude" value={location?.latitude.toFixed(6) ?? ""} readOnly />
          <RegistrationField label="Longitude" value={location?.longitude.toFixed(6) ?? ""} readOnly />
        </div>
        {(reverseLoading || addressMessage) && <p className={styles.help} role="status">{reverseLoading ? "Looking up the selected address…" : addressMessage}</p>}
      </div>
      {suggestion?.address.complete && suggestion.address.complete !== address.complete && (
        <button type="button" className={admin.btnSmall} onClick={() => mergeAddress(suggestion, true)}>Use suggested address</button>
      )}
      <details className={styles.details}>
        <summary>Enter coordinates instead</summary>
        <div className={styles.expandBody}>
          <div className={styles.grid}>
            <RegistrationField label="Pin latitude" inputMode="decimal" value={latitude} onChange={(event) => setLatitude(event.target.value)} />
            <RegistrationField label="Pin longitude" inputMode="decimal" value={longitude} onChange={(event) => setLongitude(event.target.value)} />
          </div>
          <button type="button" className={admin.btnSecondary}
            disabled={!latitude.trim() || !longitude.trim() || !validCoordinates({ latitude: Number(latitude), longitude: Number(longitude) })}
            onClick={() => void pick({ latitude: Number(latitude), longitude: Number(longitude) }, true)}>Set location</button>
        </div>
      </details>
      {error && <p className={styles.error} data-validation-error tabIndex={-1} role="alert">{error}</p>}
    </section>
  );
}
