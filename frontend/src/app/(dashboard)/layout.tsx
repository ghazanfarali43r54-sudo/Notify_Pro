
import type { ReactNode } from "react";

import Sidebar from "@/components/layout/Sidebar";
import DashboardHeader from "@/components/layout/DashboardHeader";
import AuthGuard from "@/components/shared/AuthGuard";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="dashboard-shell">
        <Sidebar />

        <div className="dashboard-main">
          <DashboardHeader />

          <main className="dashboard-content">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
