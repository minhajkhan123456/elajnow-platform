"use client";

import { Activity, Bell, ClipboardList, LayoutDashboard, LifeBuoy } from "lucide-react";
import { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const navItems = [
  { href: "/agent/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/agent/queue", label: "Waiting Queue", icon: <ClipboardList className="h-4 w-4" /> },
  { href: "/agent/active", label: "Active Consultations", icon: <Activity className="h-4 w-4" /> },
  { href: "/agent/assistance", label: "Patient Assistance", icon: <LifeBuoy className="h-4 w-4" /> },
  { href: "/agent/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
];

export function AgentShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="AGENT" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}
