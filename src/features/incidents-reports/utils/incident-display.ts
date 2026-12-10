import type { Tone } from "@/components/ui/tone";
import type { Incident } from "../types";

export function severityTone(severity: Incident["severity"]): Tone {
  if (severity === "critical") return "critical";
  if (severity === "high") return "warning";
  return "info";
}
