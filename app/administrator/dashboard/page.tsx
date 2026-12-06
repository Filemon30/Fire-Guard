import type { Metadata } from "next";
import DashboardClient from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Administrator dashboard | Fire Guard",
  description:
    "Monitor connected establishments, device health, and active fire incidents across the Fire Guard network.",
  robots: { index: false, follow: false },
};

export default function AdministratorDashboardPage() {
  return <DashboardClient />;
}
