import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import CrmDashboard from "@/components/CrmDashboard";

async function ProtectedCrm() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    redirect("/admin/login");
  }
  return <CrmDashboard />;
}

export default function AdminCrmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-t-surface flex items-center justify-center font-mono text-xs text-t-muted">
          Loading Mahalaxmi LED CRM...
        </div>
      }
    >
      <ProtectedCrm />
    </Suspense>
  );
}
