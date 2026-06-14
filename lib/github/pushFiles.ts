/**
 * lib/github/pushFiles.ts
 *
 * Pushes a list of in-memory files to a GitHub repository as a single commit.
 * Uses the Git Data API (blob → tree → commit → ref) so there is no clone step.
 *
 * Concurrently creates blobs (max 5 at a time) to stay within rate-limit headroom.
 */

import type { GitHubConfig, PushFilesInput, PushFilesResult, BlobEntry } from "@/types/github";
import { createBlob, createTree, createCommit, updateRef, getHeadSha } from "./commitChanges";

const DEFAULT_BRANCH  = "main";
const DEFAULT_MESSAGE = "chore: initial commit";
const BLOB_CONCURRENCY = 5;

/** Chunk an array into groups of `size`. */
function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function pushFiles(
  input: PushFilesInput,
  config: GitHubConfig,
): Promise<PushFilesResult> {
  const { owner, repo, files } = input;
  const branch  = input.branch        ?? DEFAULT_BRANCH;
  const message = input.commitMessage ?? DEFAULT_MESSAGE;

  console.log(
    `[github/pushFiles] Pushing ${files.length} file(s) to ${owner}/${repo}@${branch}`,
  );

  if (files.length === 0) {
    return {
      status: "failed",
      branch,
      filesPushed: [],
      error: "No files provided — nothing to push.",
    };
  }

  try {
    // ── Step 0: Get existing HEAD (auto_init creates a README commit) ─────────
    const parentSha = await getHeadSha(owner, repo, branch, config.token);
    if (parentSha) {
      console.log(`[github/pushFiles] Existing HEAD: ${parentSha.slice(0, 8)} — will use as parent`);
    }

    // ── Step 1: Create blobs (batched for rate-limit safety) ─────────────────
    console.log(`[github/pushFiles] Creating ${files.length} blob(s)…`);
    const blobs: BlobEntry[] = [];

    for (const batch of chunk(files, BLOB_CONCURRENCY)) {
      const results = await Promise.all(
        batch.map(async (f) => {
          const sha = await createBlob(owner, repo, f.content, config.token);
          console.log(`  blob: ${f.path} → ${sha.slice(0, 8)}`);
          return { path: f.path, sha } satisfies BlobEntry;
        }),
      );
      blobs.push(...results);
    }

    // ── Step 2: Create tree ───────────────────────────────────────────────────
    console.log(`[github/pushFiles] Creating tree with ${blobs.length} entries…`);
    const treeSha = await createTree(owner, repo, blobs, config.token);
    console.log(`[github/pushFiles] Tree: ${treeSha.slice(0, 8)}`);

    // ── Step 3: Create commit (parent = existing HEAD if repo was auto-inited) ─
    console.log(`[github/pushFiles] Creating commit…`);
    const parentShas = parentSha ? [parentSha] : [];
    const commitSha  = await createCommit(owner, repo, message, treeSha, config.token, parentShas);
    console.log(`[github/pushFiles] Commit: ${commitSha.slice(0, 8)}`);

    // ── Step 4: Point branch ref at new commit ────────────────────────────────
    console.log(`[github/pushFiles] Updating ref refs/heads/${branch}…`);
    await updateRef(owner, repo, branch, commitSha, config.token);

    console.log(`[github/pushFiles] Done — ${files.length} files pushed.`);

    return {
      status: "success",
      branch,
      commitSha,
      filesPushed: files.map((f) => f.path),
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[github/pushFiles] Failed: ${msg}`);
    return {
      status: "failed",
      branch,
      filesPushed: [],
      error: msg,
    };
  }
}
