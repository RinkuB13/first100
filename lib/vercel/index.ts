/**
 * lib/vercel/index.ts
 *
 * Orchestrator — top-level entry point for Phase 4.
 *
 * Flow:
 *   1. Validate env  (VERCEL_TOKEN required)
 *   2. Validate repo URL  (parse owner + repo slug)
 *   3. Create Vercel project  (idempotent)
 *   4. Trigger deployment
 *   5. Poll until READY (or timeout)
 *   6. Return structured VercelDeployResult
 *
 * Never throws. All failures are returned as typed error objects.
 */

import type {
  VercelDeployResult,
  VercelStepLog,
  VercelStepName,
} from "@/types/vercel";
import { createVercelProject, sanitizeProjectName } from "./createProject";
import { triggerDeployment } from "./triggerDeployment";
import { waitForDeployment } from "./getDeploymentStatus";

// ── Helpers ────────────────────────────────────────────────────────────────────

interface Env {
  token: string;
  teamId?: string;
}

function loadEnv(): { env: Env } | { error: string } {
  const token = process.env.VERCEL_TOKEN;
  if (!token) return { error: "VERCEL_TOKEN environment variable is not set." };
  return { env: { token, teamId: process.env.VERCEL_TEAM_ID ?? undefined } };
}

/**
 * Parses a GitHub URL into owner + repo.
 * Accepts:
 *   https://github.com/owner/repo
 *   https://github.com/owner/repo.git
 *   owner/repo
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  // Full URL form
  const urlMatch = url.match(/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/.*)?$/);
  if (urlMatch) return { owner: urlMatch[1], repo: urlMatch[2] };

  // Short "owner/repo" form
  const shortMatch = url.match(/^([^/]+)\/([^/]+?)(?:\.git)?$/);
  if (shortMatch) return { owner: shortMatch[1], repo: shortMatch[2] };

  return null;
}

function fail(
  logs: VercelStepLog[],
  step: VercelStepName,
  message: string,
): VercelDeployResult {
  logs.push({ step, status: "failed", detail: message });
  console.error(`[vercel] ✗ ${step}: ${message}`);
  return { status: "failed", logs, error: { step, message } };
}

// ── Main orchestrator ──────────────────────────────────────────────────────────

export async function deployToVercel(repositoryUrl: string): Promise<VercelDeployResult> {
  const logs: VercelStepLog[] = [];

  // ── 1. Validate env ────────────────────────────────────────────────────────
  const envResult = loadEnv();
  if ("error" in envResult) return fail(logs, "env_validation", envResult.error);

  logs.push({ step: "env_validation", status: "success" });
  const { env } = envResult;

  // ── 2. Validate & parse repository URL ────────────────────────────────────
  const parsed = parseGitHubUrl(repositoryUrl);
  if (!parsed) {
    return fail(logs, "repo_validation", `Cannot parse GitHub URL: "${repositoryUrl}"`);
  }

  logs.push({
    step: "repo_validation",
    status: "success",
    detail: `${parsed.owner}/${parsed.repo}`,
  });

  const projectName = sanitizeProjectName(parsed.repo);
  console.log(`[vercel] Deploying ${parsed.owner}/${parsed.repo} as project "${projectName}"`);

  // ── 3. Create Vercel project ───────────────────────────────────────────────
  const projectResult = await createVercelProject(
    { projectName, owner: parsed.owner, repo: parsed.repo },
    env.token,
    env.teamId,
  );

  if (projectResult.status === "failed") {
    return fail(logs, "vercel_project_creation", projectResult.error ?? "Unknown error");
  }

  logs.push({
    step: "vercel_project_creation",
    status: "success",
    detail: `${projectResult.status} — id: ${projectResult.projectId}`,
  });

  // repo is linked inside createVercelProject via gitRepository field
  logs.push({
    step: "repo_linking",
    status: "success",
    detail: `linked to github:${parsed.owner}/${parsed.repo}`,
  });

  // ── 4. Trigger deployment ──────────────────────────────────────────────────
  const triggerResult = await triggerDeployment(
    { projectName: projectResult.projectName, owner: parsed.owner, repo: parsed.repo },
    env.token,
    env.teamId,
  );

  if (triggerResult.status === "failed") {
    return fail(logs, "deployment_trigger", triggerResult.error ?? "Unknown error");
  }

  logs.push({
    step: "deployment_trigger",
    status: "success",
    detail: `id: ${triggerResult.deploymentId} — ${triggerResult.previewUrl}`,
  });

  // ── 5. Poll until READY ────────────────────────────────────────────────────
  console.log(`[vercel] Waiting for deployment ${triggerResult.deploymentId}…`);

  const statusResult = await waitForDeployment(
    triggerResult.deploymentId,
    triggerResult.previewUrl,
    env.token,
    env.teamId,
  );

  if (statusResult.status === "failed") {
    return fail(logs, "deployment_ready", statusResult.error ?? "Deployment failed");
  }

  // Timeout is non-fatal — we return the preview URL and note it in logs
  const finalUrl = statusResult.url ?? triggerResult.previewUrl;

  logs.push({
    step: "deployment_ready",
    status: statusResult.status === "timeout" ? "skipped" : "success",
    detail:
      statusResult.status === "timeout"
        ? `Timed out — check ${triggerResult.inspectorUrl}`
        : `Live at ${finalUrl}`,
  });

  console.log(`[vercel] Phase 4 complete — ${finalUrl}`);

  return {
    status: "success",
    deployment: {
      projectName: projectResult.projectName,
      url: finalUrl,
      inspectorUrl: triggerResult.inspectorUrl,
      state: statusResult.state,
    },
    logs,
  };
}
