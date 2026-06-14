// ─── Vercel Phase 4 types ──────────────────────────────────────────────────────

export type VercelDeploymentState =
  | "QUEUED"
  | "BUILDING"
  | "READY"
  | "ERROR"
  | "CANCELED";

// ── createProject ──────────────────────────────────────────────────────────────

export interface CreateProjectInput {
  projectName: string;   // sanitized, max 52 chars
  owner: string;         // GitHub owner (user or org)
  repo: string;          // GitHub repo slug
  framework?: string;    // e.g. "nextjs"
}

export interface CreateProjectResult {
  status: "created" | "already_exists" | "failed";
  projectId: string;
  projectName: string;
  error?: string;
}

// ── triggerDeployment ──────────────────────────────────────────────────────────

export interface TriggerDeploymentInput {
  projectName: string;
  owner: string;         // GitHub owner
  repo: string;          // GitHub repo slug
  ref?: string;          // branch, defaults to "main"
}

export interface TriggerDeploymentResult {
  status: "triggered" | "failed";
  deploymentId: string;
  previewUrl: string;    // https://<deployment>.vercel.app
  inspectorUrl: string;  // https://vercel.com/…/deployments/<id>
  error?: string;
}

// ── getDeploymentStatus ────────────────────────────────────────────────────────

export interface DeploymentStatusResult {
  status: "success" | "failed" | "timeout";
  state: VercelDeploymentState;
  url?: string;          // final live URL when READY
  error?: string;
}

// ── orchestrator ───────────────────────────────────────────────────────────────

export type VercelStepName =
  | "env_validation"
  | "repo_validation"
  | "vercel_project_creation"
  | "repo_linking"
  | "deployment_trigger"
  | "deployment_ready";

export interface VercelStepLog {
  step: VercelStepName;
  status: "success" | "skipped" | "failed";
  detail?: string;
}

export interface VercelDeployResult {
  status: "success" | "failed";
  deployment?: {
    projectName: string;
    url: string;          // live deployment URL
    inspectorUrl: string;
    state: VercelDeploymentState;
  };
  logs: VercelStepLog[];
  error?: {
    step: VercelStepName;
    message: string;
  };
}
