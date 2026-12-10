import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CircleGauge,
  Flame,
  Radio,
  UsersRound,
  Wifi,
  WifiOff,
} from "lucide-react";
import type { DashboardModule } from "@/config/admin-navigation";
import type { SummaryCard } from "@/features/dashboard/types";
import { formatNumber } from "@/utils/admin-format";
import styles from "@/styles/admin.module.css";

const SUMMARY_ICONS = {
  building: Building2,
  panel: Radio,
  detector: CircleGauge,
  incident: Flame,
  online: Wifi,
  offline: WifiOff,
  responder: UsersRound,
  resolved: CheckCircle2,
} as const;

export function SummaryCardButton({
  card,
  onNavigate,
}: {
  card: SummaryCard;
  onNavigate: (module: DashboardModule) => void;
}) {
  const Icon = SUMMARY_ICONS[card.icon];
  return (
    <button
      type="button"
      className={styles.summaryCard}
      data-tone={card.tone}
      onClick={() => onNavigate(card.targetModule)}
      aria-label={`${card.label}: ${card.value}. Open ${card.targetModule}`}
    >
      <span className={styles.summaryIcon}>
        <Icon size={16} />
      </span>
      <span className={styles.summaryLabel}>{card.label}</span>
      <strong className={styles.summaryValue}>{formatNumber(card.value)}</strong>
      <span className={styles.summarySupport}>{card.support}</span>
      <span className={styles.summaryFoot}>
        <i />
        {card.statusLabel}
        <ArrowUpRight size={11} />
      </span>
    </button>
  );
}
