import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: Request,
  {
    params,
  }: { params: Promise<{ projectId: string }> | { projectId: string } }
) {
  const resolvedParams = await Promise.resolve(params);
  const projectId = decodeURIComponent(resolvedParams.projectId);
  const { searchParams } = new URL(request.url);
  const connectionId = searchParams.get("connectionId");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get the specific connection or find one that has access
  let connection;

  if (connectionId) {
    const { data } = await supabase
      .from("vercel_connections")
      .select("*")
      .eq("id", connectionId)
      .eq("user_id", user.id)
      .single();
    connection = data;
  } else {
    // Try to find a connection that has access to this project
    const { data: connections } = await supabase
      .from("vercel_connections")
      .select("*")
      .eq("user_id", user.id);

    if (connections) {
      for (const conn of connections) {
        try {
          const url = conn.team_id
            ? `https://api.vercel.com/v6/deployments?projectId=${projectId}&teamId=${conn.team_id}&limit=20`
            : `https://api.vercel.com/v6/deployments?projectId=${projectId}&limit=20`;

          const response = await fetch(url, {
            headers: { Authorization: `Bearer ${conn.access_token}` },
          });

          if (response.ok) {
            connection = conn;
            break;
          }
        } catch (e) {
          continue;
        }
      }
    }
  }

  if (!connection) {
    return NextResponse.json(
      { error: "No valid Vercel connection found" },
      { status: 400 }
    );
  }

  try {
    const url = connection.team_id
      ? `https://api.vercel.com/v6/deployments?projectId=${projectId}&teamId=${connection.team_id}&limit=20`
      : `https://api.vercel.com/v6/deployments?projectId=${projectId}&limit=20`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${connection.access_token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        {
          error: error.error?.message || "Failed to fetch deployments",
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    const deployments = data.deployments.map((deployment: any) => ({
      id: deployment.uid,
      name: deployment.name,
      url: deployment.url ? `https://${deployment.url}` : null,
      state: deployment.readyState,
      target: deployment.target, // 'production' or 'preview'
      createdAt: deployment.createdAt,
      buildingAt: deployment.buildingAt,
      readyAt: deployment.ready,
      source: deployment.source, // 'git', 'cli', etc.
      meta: {
        githubCommitRef: deployment.meta?.githubCommitRef,
        githubCommitMessage: deployment.meta?.githubCommitMessage,
        githubCommitAuthorName: deployment.meta?.githubCommitAuthorName,
        githubPrId: deployment.meta?.githubPrId,
      },
    }));

    return NextResponse.json(deployments);
  } catch (error: any) {
    console.error("Error fetching deployments:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch deployments" },
      { status: 500 }
    );
  }
}

