import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { AuditLogsView } from "@/features/audit-logs/audit-logs-view";

export const metadata = {
  title: MODULE_LABELS["audit-logs"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["audit-logs"],
};

export default function AuditLogsPage() {
  return <AuditLogsView />;
}
