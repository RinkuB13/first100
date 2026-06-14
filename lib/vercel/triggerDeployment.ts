/**
 * lib/vercel/triggerDeployment.ts
 *
 * Triggers a deployment for an existing Vercel project via the REST API.
 * Uses the GitHub git source so Vercel clones from the linked repo.
 * Never throws — all failures are returned as typed results.
 */

import type { TriggerDeploymentInput, TriggerDeploymentResult } from "@/types/vercel";
import { vercelHeaders, withTeam } from "./createProject";

const API = "https://api.vercel.com";

export async function triggerDeployment(
  input: TriggerDeploymentInput,
  token: string,
  teamId?: string,
): Promise<TriggerDeploymentResult> {
  const ref = input.ref ?? "main";

  const body = {
    name: input.projectName,
    gitSource: {
      type: "github",
      ref,
      repoId: `${input.owner}/${input.repo}`,   // Vercel also accepts string form
    },
    target: "production",
  };

  console.log(
    `[vercel/triggerDeployment] Triggering deployment — project: ${input.projectName}, ref: ${ref}`,
  );

  try {
    const res = await fetch(withTeam(`${API}/v13/deployments`, teamId), {
      method: "POST",
      headers: vercelHeaders(token),
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      const msg = err.error?.message ?? `HTTP ${res.status}`;
      console.error(`[vercel/triggerDeployment] Failed: ${msg}`);
      return {
        status: "failed",
        deploymentId: "",
        previewUrl: "",
        inspectorUrl: "",
        error: msg,
      };
    }

    const data = (await res.json()) as {
      id: string;
      url: string;
      inspectorUrl?: string;
    };

    const previewUrl    = `https://${data.url}`;
    const inspectorUrl  = data.inspectorUrl ?? `https://vercel.com/deployments/${data.id}`;

    console.log(`[vercel/triggerDeployment] Triggered — id: ${data.id}, url: ${previewUrl}`);

    return {
      status: "triggered",
      deploymentId: data.id,
      previewUrl,
      inspectorUrl,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[vercel/triggerDeployment] Unexpected error: ${msg}`);
    return {
      status: "failed",
      deploymentId: "",
      previewUrl: "",
      inspectorUrl: "",
      error: msg,
    };
  }
}
