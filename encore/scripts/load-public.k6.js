import http from "k6/http";
import { check, sleep } from "k6";
export function setup() {
  if (!__ENV.BASE_URL || !/^https?:\/\//.test(__ENV.BASE_URL))
    throw new Error("Set an explicit staging BASE_URL.");
  if (!/^http:\/\/localhost:8080\/?$/.test(__ENV.BASE_URL) && __ENV.APPROVED_STAGING !== "yes")
    throw new Error("Set APPROVED_STAGING=yes only for an approved staging host.");
}
export const options = {
  scenarios: { smoke: { executor: "constant-vus", vus: 2, duration: "30s" } },
  thresholds: { http_req_failed: ["rate<0.01"], http_req_duration: ["p(95)<2000"] },
};
export default function () {
  if (!__ENV.BASE_URL)
    throw new Error(
      "Set BASE_URL to an approved staging domain. Never run against production without approval.",
    );
  for (const path of [
    "/app",
    "/app/artists",
    "/app/journal",
    "/founding-artists",
    "/api/public/health",
  ]) {
    const response = http.get(`${__ENV.BASE_URL}${path}`);
    check(response, { "successful public response": (r) => r.status === 200 });
  }
  sleep(1);
}
