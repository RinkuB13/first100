/**
 * lib/github/index.ts
 *
 * Orchestrator — top-level entry point for Phase 3.
 *
 * Validates env → creates repo → pushes files → returns structured result.
 * Never throws; all failures are returned as typed error objects.
 */

import type {
  GitHubConfig,
  GitHubPushInput,
  GitHubPushResult,
  GitHubStepLog,
} from "@/types/github";
import { createRepo, toRepoSlug } from "./createRepo";
import { pushFiles } from "./pushFiles";

// ── Env validation ─────────────────────────────────────────────────────────────

function loadConfig(): { config: GitHubConfig } | { error: string } {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return { error: "GITHUB_TOKEN environment variable is not set." };
  }
  return {
    config: {
      token,
      org: process.env.GITHUB_ORG ?? undefined,
    },
  };
}

// ── Main orchestrator ──────────────────────────────────────────────────────────

export async function pushProjectToGitHub(
  input: GitHubPushInput,
): Promise<GitHubPushResult> {
  const logs: GitHubStepLog[] = [];

  // ── 1. Validate environment ───────────────────────────────────────────────
  const configResult = loadConfig();

  if ("error" in configResult) {
    logs.push({ step: "env_validation", status: "failed", detail: configResult.error });
    console.error(`[github] ${configResult.error}`);
    return {
      status: "failed",
      files_pushed: [],
      logs,
      error: { step: "env_validation", message: configResult.error },
    };
  }

  logs.push({ step: "env_validation", status: "success" });
  const { config } = configResult;

  // ── 2. Create repository ──────────────────────────────────────────────────
  console.log(`[github] Creating repository for "${input.projectName}"…`);
  const repoResult = await createRepo(
    {
      name: toRepoSlug(input.projectName),
      description: input.description,
      isPrivate: input.isPrivate,
    },
    config,
  );

  if (repoResult.status === "failed") {
    logs.push({
      step: "repo_creation",
      status: "failed",
      detail: repoResult.error,
    });
    return {
      status: "failed",
      files_pushed: [],
      logs,
      error: { step: "repo_creation", message: repoResult.error ?? "Unknown error" },
    };
  }

  logs.push({
    step: "repo_creation",
    status: "success",
    detail: `${repoResult.status} — ${repoResult.url}`,
  });

  // ── 3. Stage files ────────────────────────────────────────────────────────
  if (!input.files || input.files.length === 0) {
    logs.push({ step: "file_staging", status: "failed", detail: "No files provided." });
    return {
      status: "failed",
      repository: { name: repoResult.repoName, url: repoResult.url, status: repoResult.status },
      files_pushed: [],
      logs,
      error: { step: "file_staging", message: "No files provided." },
    };
  }

  logs.push({
    step: "file_staging",
    status: "success",
    detail: `${input.files.length} files staged`,
  });

  console.log(`[github] Pushing ${input.files.length} file(s)…`);

  // ── 4. Push files (blob → tree → commit → ref) ────────────────────────────
  const pushResult = await pushFiles(
    {
      owner: repoResult.owner,
      repo: repoResult.repoName,
      files: input.files,
      commitMessage: "chore: initial commit — First100 project",
    },
    config,
  );

  if (pushResult.status === "failed") {
    logs.push({
      step: "file_push",
      status: "failed",
      detail: pushResult.error,
    });
    return {
      status: "failed",
      repository: { name: repoResult.repoName, url: repoResult.url, status: repoResult.status },
      files_pushed: [],
      logs,
      error: { step: "file_push", message: pushResult.error ?? "Unknown error" },
    };
  }

  logs.push({
    step: "commit_creation",
    status: "success",
    detail: `commit ${pushResult.commitSha?.slice(0, 8)}`,
  });

  logs.push({
    step: "file_push",
    status: "success",
    detail: `${pushResult.filesPushed.length} files pushed to ${pushResult.branch}`,
  });

  console.log(`[github] Phase 3 complete — ${repoResult.url}`);

  return {
    status: "success",
    repository: {
      name: repoResult.repoName,
      url: repoResult.url,
      status: repoResult.status,
    },
    files_pushed: pushResult.filesPushed,
    logs,
  };
}
