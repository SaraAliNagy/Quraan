"use client";

import * as React from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { AppHeader } from "@/components/app-header";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);

  return (
    <div className="min-h-svh">
      <AppSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <AppHeader onMenuClick={() => setSidebarOpen(true)} />
      {/* h-16 spacer pushes content below the fixed header without fighting p-* padding */}
      <div className="h-16" aria-hidden="true" />
      <main className="p-4 lg:p-8">{children}</main>
    </div>
  );
}
