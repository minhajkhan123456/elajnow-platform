"use client";

import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DoctorPageHeader } from "../../doctor-shared";
import { useAuth } from "@/lib/auth-context";

export default function DoctorSettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuth();

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Settings"
        description="Review basic account details and sign out securely from the doctor portal."
      />

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Only backend-supported settings are shown here.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 rounded-lg bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-slate-500">Signed-in email</p>
              <p className="font-medium text-slate-900">{user?.email ?? "Unknown"}</p>
            </div>
            <Badge tone={user?.status === "ACTIVE" ? "success" : user?.status === "PENDING" ? "warning" : "default"}>{user?.status ?? "Unknown"}</Badge>
          </div>

          <Button
            type="button"
            variant="danger"
            onClick={() => {
              logout();
              router.replace("/doctor/login");
            }}
          >
            Log out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
