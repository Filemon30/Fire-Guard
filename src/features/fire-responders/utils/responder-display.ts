import type { ResponderStatus } from "../types";

export const STATUS_TONE: Record<ResponderStatus, "success" | "warning" | "critical" | "info" | "offline"> = {
  available: "success",
  dispatched: "warning",
  responding: "warning",
  "on-scene": "critical",
  "on-duty": "info",
  "off-duty": "offline",
};
