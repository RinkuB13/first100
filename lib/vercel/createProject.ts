/**
 * lib/vercel/createProject.ts
 *
 * Creates a Vercel project linked to a GitHub repository.
 * If the project already exists, returns `already_exists` (not an error).
 * Never throws — all failures are returned as typed results.
 */

import type { CreateProjectInput, CreateProjectResult } from "@/types/vercel";

const API = "https://api.vercel.com";

/** Shared request headers for every Vercel API call. */
export function vercelHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

/**
 * Appends `?teamId=…` when a team ID is present.
 * Vercel ignores the param on personal accounts, so it is always safe to pass.
 */
export function withTeam(url: string, teamId?: string): string {
  if (!teamId) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}teamId=${teamId}`;
}

/**
 * Sanitize to Vercel's project name rules:
 * - max 52 chars
 * - lowercase alphanumeric + hyphens
 * - no leading/trailing hyphens
 */
export function sanitizeProjectName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 52);
}

export async function createVercelProject(
  input: CreateProjectInput,
  token: string,
  teamId?: string,
): Promise<CreateProjectResult> {
  const projectName = sanitizeProjectName(input.projectName);

  const body = {
    name: projectName,
    framework: input.framework ?? "nextjs",
    gitRepository: {
      type: "github",
      repo: `${input.owner}/${input.repo}`,
    },
    installCommand: "npm install",
    buildCommand: "npm run build",
    outputDirectory: ".next",
  };

  console.log(`[vercel/createProject] Creating project "${projectName}" linked to ${input.owner}/${input.repo}`);

  try {
    const res = await fetch(withTeam(`${API}/v9/projects`, teamId), {
      method: "POST",
      headers: vercelHeaders(token),
      body: JSON.stringify(body),
    });

    // 409 = project name already taken on this account
    if (res.status === 409) {
      console.warn(`[vercel/createProject] Project "${projectName}" already exists.`);

      // Fetch the existing project to get its ID
      const existing = await fetch(
        withTeam(`${API}/v9/projects/${projectName}`, teamId),
        { headers: vercelHeaders(token) },
      );

      if (existing.ok) {
        const data = (await existing.json()) as { id: string; name: string };
        return {
          status: "already_exists",
          projectId: data.id,
          projectName: data.name,
        };
      }

      // Can't fetch existing — still not fatal, return what we know
      return {
        status: "already_exists",
        projectId: "",
        projectName,
      };
    }

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      const msg = err.error?.message ?? `HTTP ${res.status}`;
      console.error(`[vercel/createProject] Failed: ${msg}`);
      return { status: "failed", projectId: "", projectName, error: msg };
    }

    const data = (await res.json()) as { id: string; name: string };
    console.log(`[vercel/createProject] Created: id=${data.id} name=${data.name}`);

    return { status: "created", projectId: data.id, projectName: data.name };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[vercel/createProject] Unexpected error: ${msg}`);
    return { status: "failed", projectId: "", projectName, error: msg };
  }
}
