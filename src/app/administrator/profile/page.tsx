import { MODULE_DESCRIPTIONS, MODULE_LABELS } from "@/config/admin-navigation";
import { ProfileView } from "@/features/profile/profile-view";

export const metadata = {
  title: MODULE_LABELS["profile"] + " | Fire Guard",
  description: MODULE_DESCRIPTIONS["profile"],
};

export default function ProfilePage() {
  return <ProfileView />;
}
