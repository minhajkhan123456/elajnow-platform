"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { getAvailabilityMeta } from "./utils";
import type { DoctorAvailabilityStatus } from "./types";

export function DoctorPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-3xl text-sm text-slate-600 sm:text-base">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function AvailabilityBadge({ status }: { status: DoctorAvailabilityStatus }) {
  const meta = getAvailabilityMeta(status);
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function AvailabilityToggle({
  value,
  loading,
  onChange,
}: {
  value: DoctorAvailabilityStatus;
  loading?: boolean;
  onChange: (value: DoctorAvailabilityStatus) => void;
}) {
  const options: DoctorAvailabilityStatus[] = ["ONLINE", "BUSY", "OFFLINE"];

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value === option;
        return (
          <Button
            key={option}
            type="button"
            variant={active ? "primary" : "outline"}
            size="sm"
            disabled={loading}
            onClick={() => onChange(option)}
            className={cn("min-w-[88px]", option === "OFFLINE" && active ? "bg-slate-800 hover:bg-slate-900" : "")}
          >
            {loading && active ? <Spinner className="h-4 w-4 border-white/30 border-t-white" /> : null}
            {getAvailabilityMeta(option).label}
          </Button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="max-w-md text-sm text-slate-500">{description}</p>
        {action}
      </CardContent>
    </Card>
  );
}

export function LoadingBlock({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white">
      <Spinner className="h-8 w-8" />
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  );
}

export function QuickLinkCard({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <Link href={href} className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-primary-300 hover:shadow-md">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </Link>
  );
}
