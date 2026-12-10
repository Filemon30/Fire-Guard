import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { OwnerDirectorySkeleton } from "@/features/establishment-owners/components/owner-ui";
import { getRegisteredEstablishmentsPath, isRegistryIdentifier } from "@/features/establishment-owners/navigation";
import { RegisteredEstablishmentsView } from "@/features/establishment-owners/registered-establishments-view";

export const metadata = { title: "Registered Establishments | Fire Guard" };

type OwnerPageProps = {
  params: Promise<{ ownerId: string }>;
  searchParams: Promise<{ establishment?: string | string[] }>;
};

async function OwnerContent({ params, searchParams }: OwnerPageProps) {
  const [{ ownerId }, { establishment }] = await Promise.all([params, searchParams]);
  if (!isRegistryIdentifier(ownerId)) notFound();
  if (establishment !== undefined && (typeof establishment !== "string" || !isRegistryIdentifier(establishment))) {
    redirect(getRegisteredEstablishmentsPath(ownerId));
  }
  return <RegisteredEstablishmentsView ownerId={ownerId} />;
}

export default function RegisteredEstablishmentsPage(props: OwnerPageProps) {
  return (
    <Suspense fallback={<OwnerDirectorySkeleton detail />}>
      <OwnerContent {...props} />
    </Suspense>
  );
}
