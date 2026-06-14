/**
 * app/api/github/push/route.ts
 *
 * POST /api/github/push
 *
 * Reads the project files from disk, then calls the GitHub orchestrator
 * to create the repository and push an initial commit.
 *
 * Body (JSON):
 *   {
 *     projectName?: string   // defaults to "first100"
 *     description?: string
 *     isPrivate?:   boolean  // defaults to false
 *   }
 *
 * Response: GitHubPushResult JSON
 */

import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { pushProjectToGitHub } from "@/lib/github";
import type { RepoFile, GitHubPushResult } from "@/types/github";

// ── Files to include in the pushed repository ──────────────────────────────────
//
// All paths are relative to the project root.
// Directories are expanded one level; sub-dirs recurse.
// Binary files (images, lock files) are excluded.
//
const INCLUDE_PATTERNS = [
  "app",
  "components",
  "lib",
  "types",
  "supabase/migrations",
  "supabase/seed",
  "public",
  "tailwind.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "next.config.ts",
  "next.config.mjs",
  "next.config.js",
  ".env.example",
];

const EXCLUDE_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".ico",
  ".woff", ".woff2", ".ttf", ".otf", ".eot",
  ".mp4", ".webm", ".ogg", ".mp3",
  ".zip", ".tar", ".gz",
  ".lock",
]);

const EXCLUDE_NAMES = new Set([
  "node_modules",
  ".next",
  ".git",
  ".env",
  ".env.local",
  ".DS_Store",
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
]);

const PROJECT_ROOT = path.resolve(process.cwd());

function collectFiles(target: string, rootOverride?: string): RepoFile[] {
  const root = rootOverride ?? PROJECT_ROOT;
  const abs  = path.join(root, target);

  if (!fs.existsSync(abs)) return [];

  const stat = fs.statSync(abs);

  if (stat.isFile()) {
    const ext  = path.extname(abs).toLowerCase();
    const name = path.basename(abs);
    if (EXCLUDE_EXTENSIONS.has(ext) || EXCLUDE_NAMES.has(name)) return [];
    try {
      return [{ path: target, content: fs.readFileSync(abs, "utf-8") }];
    } catch {
      return [];
    }
  }

  if (stat.isDirectory()) {
    const entries = fs.readdirSync(abs);
    const files: RepoFile[] = [];
    for (const entry of entries) {
      if (EXCLUDE_NAMES.has(entry)) continue;
      files.push(...collectFiles(path.join(target, entry), root));
    }
    return files;
  }

  return [];
}

function gatherProjectFiles(): RepoFile[] {
  const files: RepoFile[] = [];
  for (const pattern of INCLUDE_PATTERNS) {
    files.push(...collectFiles(pattern));
  }

  // Deduplicate by path (last wins)
  const map = new Map<string, RepoFile>();
  for (const f of files) map.set(f.path, f);

  // Always include package.json
  const pkgPath = path.join(PROJECT_ROOT, "package.json");
  if (fs.existsSync(pkgPath)) {
    map.set("package.json", {
      path: "package.json",
      content: fs.readFileSync(pkgPath, "utf-8"),
    });
  }

  return Array.from(map.values());
}

// ── Handler ────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse<GitHubPushResult>> {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      projectName?: string;
      description?: string;
      isPrivate?: boolean;
    };

    const projectName = body.projectName?.trim() || "first100";
    const description = body.description?.trim() || "Get your first 100 users.";
    const isPrivate   = body.isPrivate ?? false;

    console.log(`[api/github/push] Project: "${projectName}", private: ${isPrivate}`);

    // Collect source files
    const files = gatherProjectFiles();
    console.log(`[api/github/push] Collected ${files.length} files from disk.`);

    if (files.length === 0) {
      return NextResponse.json(
        {
          status: "failed",
          files_pushed: [],
          logs: [{ step: "file_staging" as const, status: "failed" as const, detail: "No files found on disk." }],
          error: { step: "file_staging" as const, message: "No project files found to push." },
        },
        { status: 400 },
      );
    }

    const result = await pushProjectToGitHub({ projectName, description, isPrivate, files });

    const httpStatus = result.status === "success" ? 200 : 500;
    return NextResponse.json(result, { status: httpStatus });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected server error";
    console.error(`[api/github/push] Unhandled error: ${msg}`);
    return NextResponse.json(
      {
        status: "failed",
        files_pushed: [],
        logs: [],
        error: { step: "repo_creation" as const, message: msg },
      },
      { status: 500 },
    );
  }
}
