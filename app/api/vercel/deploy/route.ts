/**
 * app/api/vercel/deploy/route.ts
 *
 * POST /api/vercel/deploy
 *
 * Deploys a GitHub repository to Vercel.
 *
 * Body (JSON):
 *   {
 *     repositoryUrl: string   // required — e.g. "https://github.com/owner/repo"
 *                             //            or   "owner/repo"
 *   }
 *
 * Falls back to GITHUB_REPOSITORY_URL env var when body is omitted.
 *
 * Response: VercelDeployResult JSON
 */

import { NextRequest, NextResponse } from "next/server";
import { deployToVercel } from "@/lib/vercel";
import type { VercelDeployResult } from "@/types/vercel";

export async function POST(req: NextRequest): Promise<NextResponse<VercelDeployResult>> {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      repositoryUrl?: string;
    };

    // Accept from body or fall back to env
    const repositoryUrl =
      body.repositoryUrl?.trim() ||
      process.env.GITHUB_REPOSITORY_URL?.trim() ||
      "";

    if (!repositoryUrl) {
      return NextResponse.json(
        {
          status: "failed",
          logs: [],
          error: {
            step: "repo_validation" as const,
            message:
              "repositoryUrl is required. Provide it in the request body or set GITHUB_REPOSITORY_URL env var.",
          },
        },
        { status: 400 },
      );
    }

    console.log(`[api/vercel/deploy] Deploying: ${repositoryUrl}`);

    const result = await deployToVercel(repositoryUrl);

    const httpStatus = result.status === "success" ? 200 : 500;
    return NextResponse.json(result, { status: httpStatus });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected server error";
    console.error(`[api/vercel/deploy] Unhandled error: ${msg}`);
    return NextResponse.json(
      {
        status: "failed",
        logs: [],
        error: { step: "deployment_trigger" as const, message: msg },
      },
      { status: 500 },
    );
  }
}
