"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";

interface SettingsData {
  id: string;
  commissionPercent: number;
  consultationFee: number;
}

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [commissionPercent, setCommissionPercent] = useState("");
  const [consultationFee, setConsultationFee] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch<SettingsData>("/api/admin/settings");
      setSettings(response);
      setCommissionPercent(String(response.commissionPercent));
      setConsultationFee((response.consultationFee / 100).toFixed(2));
    } catch (error) {
      toast("Unable to load settings", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function saveSettings() {
    const commission = Math.round(Number(commissionPercent));
    const feeCents = Math.round(Number(consultationFee) * 100);

    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      toast("Invalid commission", "Commission must be a number from 0 to 100.", "error");
      return;
    }
    if (!Number.isFinite(feeCents) || feeCents < 0) {
      toast("Invalid fee", "Consultation fee must be zero or greater.", "error");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch<SettingsData>("/api/admin/settings", {
        method: "PATCH",
        body: { commissionPercent: commission, consultationFee: feeCents },
      });
      setSettings(response);
      setCommissionPercent(String(response.commissionPercent));
      setConsultationFee((response.consultationFee / 100).toFixed(2));
      toast("Settings updated", "Platform settings have been saved.", "success");
    } catch (error) {
      toast("Unable to save settings", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Manage platform commission and consultation pricing.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Platform settings</CardTitle>
            <CardDescription>Values are saved directly to the live platform settings record.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[220px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : settings ? (
              <div className="max-w-xl space-y-4">
                <div>
                  <Label htmlFor="commissionPercent">Commission percent</Label>
                  <Input id="commissionPercent" type="number" min="0" max="100" value={commissionPercent} onChange={(event) => setCommissionPercent(event.target.value)} />
                </div>
                <div>
                  <Label htmlFor="consultationFee">Consultation fee (USD)</Label>
                  <Input id="consultationFee" type="number" min="0" step="0.01" value={consultationFee} onChange={(event) => setConsultationFee(event.target.value)} />
                </div>
                <Button loading={saving} onClick={() => void saveSettings()}>
                  Save settings
                </Button>
              </div>
            ) : (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-slate-600">Settings could not be loaded.</p>
                <Button onClick={() => void loadSettings()}>Try again</Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
