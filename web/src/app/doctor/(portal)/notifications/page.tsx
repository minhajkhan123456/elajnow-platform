"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DoctorPageHeader, EmptyState, LoadingBlock } from "../../doctor-shared";
import type { NotificationItem } from "../../types";
import { getErrorMessage } from "../../utils";

export default function DoctorNotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);

  const loadNotifications = useCallback(async (showErrorToast = true) => {
    try {
      const response = await apiFetch<NotificationItem[]>("/api/notifications/mine");
      setNotifications(response);
    } catch (error) {
      if (showErrorToast) toast("Unable to load notifications", getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadNotifications(false);
  }, [loadNotifications]);

  async function markAsRead(notification: NotificationItem) {
    if (notification.read) return;
    setMarkingId(notification.id);
    try {
      await apiFetch(`/api/notifications/${notification.id}/read`, { method: "PATCH" });
      setNotifications((prev) => prev.map((item) => (item.id === notification.id ? { ...item, read: true } : item)));
      toast("Notification marked as read", notification.title, "success");
    } catch (error) {
      toast("Unable to update notification", getErrorMessage(error), "error");
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Notifications"
        description="Keep track of consultation updates, assignments, and patient-facing events tied to your account."
      />

      {loading ? <LoadingBlock label="Loading notifications..." /> : null}
      {!loading && notifications.length === 0 ? (
        <EmptyState title="No notifications" description="New platform alerts and consultation updates will appear here." />
      ) : null}

      {!loading ? (
        <div className="grid gap-4">
          {notifications.map((notification) => (
            <Card key={notification.id} className={!notification.read ? "border-primary-200" : undefined}>
              <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between">
                <button
                  type="button"
                  onClick={() => void markAsRead(notification)}
                  className="flex-1 text-left"
                  disabled={notification.read || markingId === notification.id}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">{notification.title}</p>
                    {!notification.read ? <Badge tone="info">Unread</Badge> : <Badge>Read</Badge>}
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{notification.body || "No additional details provided."}</p>
                  <p className="mt-3 text-xs text-slate-400">{formatDate(notification.createdAt)} • {notification.type}</p>
                </button>
                {!notification.read ? (
                  <Button
                    type="button"
                    variant="outline"
                    loading={markingId === notification.id}
                    onClick={() => void markAsRead(notification)}
                  >
                    <CheckCheck className="h-4 w-4" />
                    Mark read
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
