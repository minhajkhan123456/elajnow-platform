import {
  LayoutDashboard,
  Stethoscope,
  ClipboardList,
  FileText,
  FolderHeart,
  CreditCard,
  UserCircle,
  Bell,
  Settings,
} from "lucide-react";
import { NavItem } from "@/components/layout/dashboard-shell";

export const patientNavItems: NavItem[] = [
  { href: "/patient/dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/patient/consult", label: "Consult a Doctor", icon: <Stethoscope className="h-4 w-4" /> },
  { href: "/patient/consultations", label: "My Consultations", icon: <ClipboardList className="h-4 w-4" /> },
  { href: "/patient/prescriptions", label: "Prescriptions", icon: <FileText className="h-4 w-4" /> },
  { href: "/patient/records", label: "Medical Records", icon: <FolderHeart className="h-4 w-4" /> },
  { href: "/patient/payments", label: "Payments", icon: <CreditCard className="h-4 w-4" /> },
  { href: "/patient/profile", label: "My Profile", icon: <UserCircle className="h-4 w-4" /> },
  { href: "/patient/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
  { href: "/patient/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
];
