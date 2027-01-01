import { SymptomChecker } from "@/components/SymptomChecker";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listSpecialties } from "@/lib/doctors/queries";

export default async function SymptomCheckPage() {
  const [specialties, user] = await Promise.all([
    // The danger signs must show even when the database or sign-in is down.
    listSpecialties().catch(() => []),
    getCurrentUser().catch(() => null),
  ]);
  return <SymptomChecker specialties={specialties} canSave={user?.role === "patient"} signedIn={user !== null} />;
}
