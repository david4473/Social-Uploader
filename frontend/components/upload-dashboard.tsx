"use client";

import { UploadDashboardView } from "./dashboard-view";
import { useUploadDashboardController } from "./dashboard-controller";

export function UploadDashboard() {
  const controller = useUploadDashboardController();
  return <UploadDashboardView {...controller} />;
}
