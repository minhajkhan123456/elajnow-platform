"use client";

import type { ReactNode } from "react";
import {
  Activity,
  Bell,
  Clock3,
  Inbox,
  LayoutDashboard,
  Settings,
  Stethoscope,
  UserRound,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const navItems = [
  { href: "/doctor/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/doctor/requests", label: "Consultation Requests", icon: <Inbox className="h-4 w-4" /> },
  { href: "/doctor/active", label: "Active Consultations", icon: <Activity className="h-4 w-4" /> },
  { href: "/doctor/earnings", label: "Earnings", icon: <Wallet className="h-4 w-4" /> },
  { href: "/doctor/profile", label: "Professional Profile", icon: <UserRound className="h-4 w-4" /> },
  { href: "/doctor/availability", label: "Availability", icon: <Clock3 className="h-4 w-4" /> },
  { href: "/doctor/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
  { href: "/doctor/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
];

export function DoctorPortalShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="DOCTOR" navItems={navItems.map((item) => ({ ...item, icon: item.icon ?? <Stethoscope className="h-4 w-4" /> }))}>
      {children}
    </DashboardShell>
  );
}
