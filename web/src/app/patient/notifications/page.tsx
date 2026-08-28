"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  title: string;
  body?: string | null;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[] | null>(null);

  function load() {
    apiFetch<Notification[]>("/api/notifications/mine")
      .then(setNotifications)
      .catch(() => setNotifications([]));
  }

  useEffect(load, []);

  async function markRead(id: string) {
    await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    load();
  }

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Notifications</h1>
      {!notifications ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-slate-500">You&apos;re all caught up.</p>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={cn("cursor-pointer", !n.read && "border-primary-300 bg-primary-50/40")}
              onClick={() => !n.read && markRead(n.id)}
            >
              <CardContent className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-slate-900">{n.title}</p>
                  {n.body && <p className="text-sm text-slate-500">{n.body}</p>}
                  <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt)}</p>
                </div>
                {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary-600" />}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
