import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Building2 } from "lucide-react";
import type { EstablishmentRuntime } from "@/features/establishments/types";
import styles from "../../establishment-owners.module.css";

export function EstablishmentTabs({ sites, selectedId, onSelect, children }: {
  sites: EstablishmentRuntime[];
  selectedId: string;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = sites.findIndex((site) => site.id === selectedId);

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(sites[index].id);
      return;
    }

    const destinations: Record<string, number> = {
      ArrowLeft: (index + sites.length - 1) % sites.length,
      ArrowRight: (index + 1) % sites.length,
      Home: 0,
      End: sites.length - 1,
    };
    const next = destinations[event.key];
    if (typeof next !== "number") return;
    event.preventDefault();
    buttons.current[next]?.focus();
  }

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label="Registered establishments">
        {sites.map((site, index) => (
          <button key={site.id} id={`${id}-tab-${index}`} type="button" role="tab"
            ref={(button) => { buttons.current[index] = button; }}
            aria-selected={site.id === selectedId} aria-controls={`${id}-panel-${index}`}
            tabIndex={site.id === selectedId ? 0 : -1} onKeyDown={(event) => handleTabKey(event, index)}
            onClick={() => onSelect(site.id)}>
            <Building2 size={15} aria-hidden="true" /> {site.name}
          </button>
        ))}
      </div>
      {sites.map((site, index) => site.id !== selectedId &&
        <div key={site.id} id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} hidden />)}
      <div className={styles.tabPanel} id={`${id}-panel-${selectedIndex}`} role="tabpanel" aria-labelledby={`${id}-tab-${selectedIndex}`} tabIndex={0}>
        {children}
      </div>
    </>
  );
}
