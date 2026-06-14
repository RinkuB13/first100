/**
 * lib/github/commitChanges.ts
 *
 * Low-level Git Data API helpers.
 * Creates blobs → tree → commit → ref in a single atomic operation.
 *
 * Used by pushFiles.ts.  Not called directly from outside lib/github/.
 */

import type { BlobEntry } from "@/types/github";

const API = "https://api.github.com";

export function gitHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

async function post<T>(url: string, token: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: gitHeaders(token),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message ?? `HTTP ${res.status} — ${url}`);
  }
  return res.json() as Promise<T>;
}

// ── 0. Get current HEAD ────────────────────────────────────────────────────────

/**
 * Returns the current HEAD commit SHA for a branch.
 * Used to set the parent commit when pushing to an auto-initialised repo.
 */
export async function getHeadSha(
  owner: string,
  repo: string,
  branch: string,
  token: string,
): Promise<string | null> {
  const res = await fetch(
    `${API}/repos/${owner}/${repo}/git/ref/heads/${branch}`,
    { headers: gitHeaders(token) },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { object: { sha: string } };
  return data.object.sha;
}

// ── 1. Blob ────────────────────────────────────────────────────────────────────

export async function createBlob(
  owner: string,
  repo: string,
  content: string,
  token: string,
): Promise<string> {
  const data = await post<{ sha: string }>(
    `${API}/repos/${owner}/${repo}/git/blobs`,
    token,
    { content, encoding: "utf-8" },
  );
  return data.sha;
}

// ── 2. Tree ────────────────────────────────────────────────────────────────────

export async function createTree(
  owner: string,
  repo: string,
  blobs: BlobEntry[],
  token: string,
  baseTreeSha?: string,
): Promise<string> {
  const tree = blobs.map((b) => ({
    path: b.path,
    mode: "100644",   // regular file
    type: "blob",
    sha: b.sha,
  }));

  const body: Record<string, unknown> = { tree };
  if (baseTreeSha) body.base_tree = baseTreeSha;

  const data = await post<{ sha: string }>(
    `${API}/repos/${owner}/${repo}/git/trees`,
    token,
    body,
  );
  return data.sha;
}

// ── 3. Commit ──────────────────────────────────────────────────────────────────

export async function createCommit(
  owner: string,
  repo: string,
  message: string,
  treeSha: string,
  token: string,
  parentShas: string[] = [],
): Promise<string> {
  const body: Record<string, unknown> = { message, tree: treeSha };
  if (parentShas.length > 0) body.parents = parentShas;

  const data = await post<{ sha: string }>(
    `${API}/repos/${owner}/${repo}/git/commits`,
    token,
    body,
  );
  return data.sha;
}

// ── 4. Ref ─────────────────────────────────────────────────────────────────────

/**
 * Creates `refs/heads/{branch}` for a brand-new repo (no existing ref).
 * If the ref already exists, force-updates it instead.
 */
export async function updateRef(
  owner: string,
  repo: string,
  branch: string,
  commitSha: string,
  token: string,
): Promise<void> {
  const refPath = `refs/heads/${branch}`;
  const url     = `${API}/repos/${owner}/${repo}/git/${refPath}`;

  // Try PATCH first (update existing ref)
  const patchRes = await fetch(url, {
    method: "PATCH",
    headers: gitHeaders(token),
    body: JSON.stringify({ sha: commitSha, force: true }),
  });

  if (patchRes.ok) {
    console.log(`[github/commitChanges] Updated ref ${refPath} → ${commitSha}`);
    return;
  }

  // Ref doesn't exist yet — create it
  const postRes = await fetch(`${API}/repos/${owner}/${repo}/git/refs`, {
    method: "POST",
    headers: gitHeaders(token),
    body: JSON.stringify({ ref: refPath, sha: commitSha }),
  });

  if (!postRes.ok) {
    const err = (await postRes.json().catch(() => ({}))) as { message?: string };
    throw new Error(err.message ?? `Could not create ref ${refPath}`);
  }

  console.log(`[github/commitChanges] Created ref ${refPath} → ${commitSha}`);
}
