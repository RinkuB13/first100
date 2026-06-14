/**
 * lib/vercel/getDeploymentStatus.ts
 *
 * Polls Vercel until the deployment reaches a terminal state (READY | ERROR | CANCELED).
 * Max 12 attempts × 5 s = 60 s timeout.
 * Never throws — all outcomes are returned as typed results.
 */

import type { VercelDeploymentState, DeploymentStatusResult } from "@/types/vercel";
import { vercelHeaders, withTeam } from "./createProject";

const API           = "https://api.vercel.com";
const POLL_INTERVAL = 5_000;   // ms
const MAX_ATTEMPTS  = 12;      // 60 s total

const TERMINAL = new Set<VercelDeploymentState>(["READY", "ERROR", "CANCELED"]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function waitForDeployment(
  deploymentId: string,
  initialUrl: string,
  token: string,
  teamId?: string,
): Promise<DeploymentStatusResult> {
  console.log(`[vercel/getDeploymentStatus] Polling deployment ${deploymentId}…`);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(
        withTeam(`${API}/v13/deployments/${deploymentId}`, teamId),
        { headers: vercelHeaders(token) },
      );

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
        const msg = err.error?.message ?? `HTTP ${res.status}`;
        console.error(`[vercel/getDeploymentStatus] Poll error (attempt ${attempt}): ${msg}`);

        if (attempt === MAX_ATTEMPTS) {
          return { status: "failed", state: "ERROR", error: msg };
        }
        await sleep(POLL_INTERVAL);
        continue;
      }

      const data = (await res.json()) as {
        readyState: VercelDeploymentState;
        url?: string;
      };

      const state = data.readyState;
      console.log(`[vercel/getDeploymentStatus] Attempt ${attempt}/${MAX_ATTEMPTS} — state: ${state}`);

      if (TERMINAL.has(state)) {
        if (state === "READY") {
          const liveUrl = data.url ? `https://${data.url}` : initialUrl;
          console.log(`[vercel/getDeploymentStatus] READY — ${liveUrl}`);
          return { status: "success", state, url: liveUrl };
        }

        // ERROR or CANCELED
        const msg = `Deployment ended with state: ${state}`;
        console.error(`[vercel/getDeploymentStatus] ${msg}`);
        return { status: "failed", state, error: msg };
      }

      // Still QUEUED or BUILDING — keep polling
      await sleep(POLL_INTERVAL);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[vercel/getDeploymentStatus] Unexpected error (attempt ${attempt}): ${msg}`);

      if (attempt === MAX_ATTEMPTS) {
        return { status: "failed", state: "ERROR", error: msg };
      }
      await sleep(POLL_INTERVAL);
    }
  }

  // Exhausted all attempts
  console.warn(`[vercel/getDeploymentStatus] Timeout after ${MAX_ATTEMPTS} attempts.`);
  return {
    status: "timeout",
    state: "BUILDING",
    url: initialUrl,   // return the preview URL we already have
    error: `Deployment did not reach READY within ${(MAX_ATTEMPTS * POLL_INTERVAL) / 1000}s — check Vercel dashboard.`,
  };
}
