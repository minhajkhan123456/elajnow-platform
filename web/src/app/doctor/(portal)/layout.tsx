"use client";

import type { ReactNode } from "react";
import { DoctorPortalShell } from "../doctor-portal-shell";

export default function DoctorPortalLayout({ children }: { children: ReactNode }) {
  return <DoctorPortalShell>{children}</DoctorPortalShell>;
}
