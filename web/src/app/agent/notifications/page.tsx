"use client";

import { useCallback, useEffect, useState } from "react";
import { AgentShell } from "@/components/agent/agent-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read: boolean;
  createdAt: string;
}

export default function AgentNotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch<NotificationItem[]>("/api/notifications/mine");
      setNotifications(response);
    } catch (error) {
      toast("Unable to load notifications", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function markAsRead(id: string) {
    setMarkingId(id);
    try {
      const updated = await apiFetch<NotificationItem>(`/api/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((current) => current.map((item) => (item.id === id ? updated : item)));
    } catch (error) {
      toast("Unable to update notification", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <AgentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">Review assignment updates and platform alerts for your account.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent notifications</CardTitle>
            <CardDescription>Unread notifications stay highlighted until you mark them as read.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[220px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No notifications yet.</p>
                <p className="text-sm text-slate-500">New updates will appear here as soon as they are created.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {notifications.map((notification) => (
                  <div key={notification.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-slate-900">{notification.title}</h2>
                          <Badge tone={notification.read ? "default" : "info"}>{notification.read ? "Read" : "Unread"}</Badge>
                        </div>
                        <p className="mt-1 text-xs uppercase tracking-wide text-slate-500">{notification.type.replaceAll("_", " ")}</p>
                      </div>
                      {!notification.read && (
                        <Button size="sm" variant="outline" loading={markingId === notification.id} onClick={() => void markAsRead(notification.id)}>
                          Mark as read
                        </Button>
                      )}
                    </div>
                    {notification.body && <p className="mt-4 text-sm text-slate-700">{notification.body}</p>}
                    <p className="mt-4 text-xs text-slate-500">{formatDate(notification.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AgentShell>
  );
}
