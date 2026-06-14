/**
 * lib/github/createRepo.ts
 *
 * Creates a GitHub repository via the REST API.
 * Uses GITHUB_ORG when set, otherwise falls back to the authenticated user.
 * Never throws — always returns a typed result.
 */

import type { GitHubConfig, CreateRepoInput, CreateRepoResult } from "@/types/github";

const API = "https://api.github.com";

function headers(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

/** Converts any string to a lowercase, URL-safe repo slug. */
export function toRepoSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

/**
 * Resolve the authenticated user's login so we can build full repo URLs
 * even when no org is specified.
 */
async function resolveOwner(token: string): Promise<string> {
  const res = await fetch(`${API}/user`, { headers: headers(token) });
  if (!res.ok) throw new Error(`Could not resolve GitHub user (${res.status})`);
  const data = (await res.json()) as { login: string };
  return data.login;
}

export async function createRepo(
  input: CreateRepoInput,
  config: GitHubConfig,
): Promise<CreateRepoResult> {
  const slug = toRepoSlug(input.name);

  try {
    const owner = config.org ?? (await resolveOwner(config.token));

    // ── Determine endpoint ────────────────────────────────────────────────────
    // POST /orgs/{org}/repos  OR  POST /user/repos
    const endpoint = config.org
      ? `${API}/orgs/${config.org}/repos`
      : `${API}/user/repos`;

    const body = {
      name: slug,
      description: input.description ?? "",
      private: input.isPrivate ?? false,
      auto_init: true,            // creates initial README so HEAD/main exists for Git Data API
      has_issues: true,
      has_projects: false,
      has_wiki: false,
    };

    console.log(`[github/createRepo] POST ${endpoint} — repo: ${slug}`);

    const res = await fetch(endpoint, {
      method: "POST",
      headers: headers(config.token),
      body: JSON.stringify(body),
    });

    // 422 = repo already exists (Unprocessable Entity)
    if (res.status === 422) {
      console.warn(`[github/createRepo] Repository "${slug}" already exists.`);
      return {
        status: "already_exists",
        repoName: slug,
        url: `https://github.com/${owner}/${slug}`,
        apiUrl: `${API}/repos/${owner}/${slug}`,
        owner,
      };
    }

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      const msg = err.message ?? `HTTP ${res.status}`;
      console.error(`[github/createRepo] Failed: ${msg}`);
      return {
        status: "failed",
        repoName: slug,
        url: "",
        apiUrl: "",
        owner,
        error: msg,
      };
    }

    const data = (await res.json()) as { full_name: string; html_url: string; url: string };
    console.log(`[github/createRepo] Created: ${data.html_url}`);

    return {
      status: "created",
      repoName: slug,
      url: data.html_url,
      apiUrl: data.url,
      owner,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[github/createRepo] Unexpected error: ${msg}`);
    return {
      status: "failed",
      repoName: slug,
      url: "",
      apiUrl: "",
      owner: config.org ?? "unknown",
      error: msg,
    };
  }
}
