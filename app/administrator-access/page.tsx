import { redirect } from "next/navigation";
import { sharedProvider, legacyAdminProvider, signInPath } from "@/components/landing/access";

export default function AdministratorAccess() {
  redirect(sharedProvider || legacyAdminProvider || signInPath);
}
