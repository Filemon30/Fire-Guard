import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminClient from "@/components/layout/admin-client";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdministratorLayout({ children }: { children: ReactNode }) {
  return <AdminClient>{children}</AdminClient>;
}
