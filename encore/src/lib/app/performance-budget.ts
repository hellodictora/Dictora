// Targets, not claims about production field measurements.
export const PUBLIC_PERFORMANCE_BUDGET = {
  lcpMs: 2500,
  inpMs: 200,
  cls: 0.1,
  imageBytes: 250000,
  initialJsGzipBytes: 250000,
} as const;
export function performanceWithinBudget(metric: "LCP" | "INP" | "CLS", value: number) {
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    value <=
      PUBLIC_PERFORMANCE_BUDGET[metric === "LCP" ? "lcpMs" : metric === "INP" ? "inpMs" : "cls"]
  );
}
