"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Settings</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <span className="text-slate-500">Email:</span> {user?.email}
            </p>
            <p>
              <span className="text-slate-500">Account status:</span> {user?.status ?? "ACTIVE"}
            </p>
            <Link href="/patient/profile" className="font-medium text-primary-600 hover:underline">
              Edit personal & medical info
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Help & Support</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-slate-500">
              Need help with your account or a consultation? Reach our support team.
            </p>
            <Link href="/contact" className="font-medium text-primary-600 hover:underline">
              Contact support
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Session</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              variant="danger"
              onClick={() => {
                logout();
                router.replace("/patient/login");
              }}
            >
              Log out
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
