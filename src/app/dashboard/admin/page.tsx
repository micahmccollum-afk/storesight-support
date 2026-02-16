import { cookies } from "next/headers";
import { verifySessionToken } from "@/lib/admin-session";
import { getAdminEmailsFromConfig } from "@/lib/firebase-admin";
import { AdminContent } from "@/app/dashboard/admin/admin-content";
import { AdminSignInGate } from "@/app/dashboard/admin/admin-sign-in-gate";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("admin_session")?.value;

  if (sessionToken) {
    const session = verifySessionToken(sessionToken);
    if (session) {
      let adminEmails: string[];
      try {
        adminEmails = await getAdminEmailsFromConfig();
      } catch {
        adminEmails = [];
      }
      const normalized = session.email.trim().toLowerCase();
      const isApproved = adminEmails.some(
        (e) => e.trim().toLowerCase() === normalized
      );
      if (isApproved) {
        return <AdminContent />;
      }
      cookieStore.delete("admin_session");
    }
  }

  return <AdminSignInGate />;
}
