import { Suspense } from "react";
import { AnalyticsPage } from "@/features/analytics/components/analytics-page";

export default function AnalyticsRoute() {
  return (
    <Suspense>
      <AnalyticsPage />
    </Suspense>
  );
}
