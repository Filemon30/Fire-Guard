"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/shared/brand";
import styles from "@/styles/admin.module.css";

const AdminLayout = dynamic(() => import("./admin-layout"), {
  ssr: false,
  loading: () => <DashboardBootScreen />,
});

function DashboardBootScreen() {
  return (
    <div className={styles.bootScreen} role="status" aria-live="polite">
      <div className={styles.bootBrand}>
        <Logo size={42} />
        <span>
          Fire <b>Guard</b>
          <small>Emergency console</small>
        </span>
      </div>
      <div className={styles.bootCard}>
        <span className={styles.bootIcon}>
          <ShieldCheck size={17} />
        </span>
        <div>
          <strong>Preparing monitoring console</strong>
          <p>
            Loading the local simulation records, device telemetry, and map layers
            stored in this browser.
          </p>
        </div>
      </div>
      <div className={styles.bootBar} aria-hidden="true">
        <i />
      </div>
      <small className={styles.bootNote}>
        Frontend simulation only · No physical alarm or dispatch connection
      </small>
    </div>
  );
}

export default function AdminClient({ children }: { children: ReactNode }) {
  return <AdminLayout>{children}</AdminLayout>;
}
