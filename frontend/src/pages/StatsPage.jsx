import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import InstitutionStats from "../components/stats/InstitutionStats";
import OverviewStats from "../components/stats/OverviewStats";

/**
 * Statistik Penggunaan.
 *  - Super admin : gambaran seluruh aplikasi + detail tiap instansi + ekspor Excel.
 *  - Internal    : statistik instansinya sendiri.
 */
export default function StatsPage() {
  const { isSuperAdmin } = useAuth();
  const [institutionId, setInstitutionId] = useState(null);

  if (!isSuperAdmin) return <InstitutionStats />;
  if (institutionId) return <InstitutionStats institutionId={institutionId} onBack={() => setInstitutionId(null)} />;
  return <OverviewStats onOpenInstitution={setInstitutionId} />;
}
