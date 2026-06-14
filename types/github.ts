// ─── GitHub Phase 3 types ──────────────────────────────────────────────────────

export interface GitHubConfig {
  token: string;
  org?: string;
  /** true = private repo, false = public. Defaults to false */
  private?: boolean;
}

// ── createRepo ─────────────────────────────────────────────────────────────────

export interface CreateRepoInput {
  name: string;        // URL-safe slug, e.g. "first100-demo-product"
  description?: string;
  isPrivate?: boolean;
}

export interface CreateRepoResult {
  status: "created" | "already_exists" | "failed";
  repoName: string;
  url: string;         // https://github.com/owner/repo
  apiUrl: string;      // https://api.github.com/repos/owner/repo
  owner: string;
  error?: string;
}

// ── pushFiles ──────────────────────────────────────────────────────────────────

export interface RepoFile {
  path: string;        // relative to repo root, e.g. "app/page.tsx"
  content: string;     // raw UTF-8 content (not base64)
}

export interface PushFilesInput {
  owner: string;
  repo: string;
  files: RepoFile[];
  commitMessage?: string;
  branch?: string;     // defaults to "main"
}

export interface PushFilesResult {
  status: "success" | "failed";
  branch: string;
  commitSha?: string;
  filesPushed: string[];
  error?: string;
}

// ── commitChanges (low-level Git Data API) ─────────────────────────────────────

export interface BlobEntry {
  path: string;
  sha: string;
}

// ── orchestrator (index) ───────────────────────────────────────────────────────

export interface GitHubPushInput {
  projectName: string;       // human name, e.g. "First100 Demo"
  description?: string;
  isPrivate?: boolean;
  files: RepoFile[];
}

export interface GitHubStepLog {
  step: "env_validation" | "repo_creation" | "file_staging" | "commit_creation" | "file_push";
  status: "success" | "skipped" | "failed";
  detail?: string;
}

export interface GitHubPushResult {
  status: "success" | "failed";
  repository?: {
    name: string;
    url: string;
    status: "created" | "already_exists";
  };
  files_pushed: string[];
  logs: GitHubStepLog[];
  error?: {
    step: GitHubStepLog["step"];
    message: string;
  };
}
