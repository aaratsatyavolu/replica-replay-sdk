import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get user's Vercel connections
  const { data: connections } = await supabase
    .from("vercel_connections")
    .select("*")
    .eq("user_id", user.id);

  if (!connections || connections.length === 0) {
    return NextResponse.json(
      { error: "No Vercel connection found" },
      { status: 400 }
    );
  }

  const allProjects: any[] = [];

  for (const connection of connections) {
    try {
      const url = connection.team_id
        ? `https://api.vercel.com/v9/projects?teamId=${connection.team_id}`
        : "https://api.vercel.com/v9/projects";

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${connection.access_token}`,
        },
      });

      if (!response.ok) {
        console.error(
          `Failed to fetch projects for connection ${connection.id}`
        );
        continue;
      }

      const data = await response.json();

      const projectsWithConnection = data.projects.map((project: any) => ({
        id: project.id,
        name: project.name,
        framework: project.framework,
        latestDeployment: project.latestDeployments?.[0]
          ? {
              id: project.latestDeployments[0].id,
              url: project.latestDeployments[0].url,
              state: project.latestDeployments[0].readyState,
              createdAt: project.latestDeployments[0].createdAt,
            }
          : null,
        link: project.link
          ? {
              type: project.link.type,
              repo: project.link.repo,
              repoId: project.link.repoId,
            }
          : null,
        updatedAt: project.updatedAt,
        connection_id: connection.id,
        team_name: connection.team_name,
        team_id: connection.team_id,
      }));

      allProjects.push(...projectsWithConnection);
    } catch (error) {
      console.error(`Error fetching projects for connection ${connection.id}:`, error);
    }
  }

  // Sort by most recently updated
  allProjects.sort((a, b) => b.updatedAt - a.updatedAt);

  return NextResponse.json(allProjects);
}
