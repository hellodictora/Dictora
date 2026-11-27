import { useEffect } from "react";
import { performanceWithinBudget } from "@/lib/app/performance-budget";
export function PublicPerformance() {
  useEffect(() => {
    let alive = true;
    void import("web-vitals")
      .then(({ onCLS, onINP, onLCP }) => {
        const report = (metric: { name: "LCP" | "INP" | "CLS"; value: number; rating: string }) => {
          if (alive)
            console.info(
              "[Encore page performance]",
              metric.name,
              Math.round(metric.value * 1000) / 1000,
              performanceWithinBudget(metric.name, metric.value) ? "within budget" : "over budget",
            );
        };
        onCLS(report);
        onINP(report);
        onLCP(report);
      })
      .catch(() => {
        /* Performance diagnostics never block browsing. */
      });
    return () => {
      alive = false;
    };
  }, []);
  return null;
}
