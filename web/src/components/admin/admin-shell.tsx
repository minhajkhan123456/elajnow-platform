"use client";

import { ClipboardList, CreditCard, FileText, LayoutDashboard, Settings, Stethoscope, UserCog, Users } from "lucide-react";
import { ReactNode } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";

const navItems = [
  { href: "/admin/overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/admin/doctors", label: "Doctors", icon: <Stethoscope className="h-4 w-4" /> },
  { href: "/admin/patients", label: "Patients", icon: <Users className="h-4 w-4" /> },
  { href: "/admin/agents", label: "Agents", icon: <UserCog className="h-4 w-4" /> },
  { href: "/admin/payments", label: "Payments", icon: <CreditCard className="h-4 w-4" /> },
  { href: "/admin/consultations", label: "Consultations", icon: <ClipboardList className="h-4 w-4" /> },
  { href: "/admin/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: <FileText className="h-4 w-4" /> },
];

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="ADMIN" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}
