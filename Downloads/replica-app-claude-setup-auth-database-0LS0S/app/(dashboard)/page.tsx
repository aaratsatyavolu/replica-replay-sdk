import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { OnboardingTodos } from "@/components/dashboard/OnboardingTodos";
import { ProjectCreationView } from "@/components/dashboard/ProjectCreationView";
import type { Tables } from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: installations },
    { data: vercelConnections },
    { data: netlifyConnections },
    { data: projects },
  ] = await Promise.all([
    supabase
      .from("github_installations")
      .select("*")
      .eq("user_id", user.id)
      .is("suspended_at", null),
    supabase.from("vercel_connections").select("*").eq("user_id", user.id),
    supabase.from("netlify_connections").select("*").eq("user_id", user.id),
    supabase.from("projects").select("*").eq("user_id", user.id),
  ]);

  const hasGitHub = !!(installations && installations.length > 0);
  const hasVercel = !!(vercelConnections && vercelConnections.length > 0);
  const hasNetlify = !!(netlifyConnections && netlifyConnections.length > 0);
  const hasDeploymentPlatform = hasVercel || hasNetlify;

  // Show ProjectCreationView if GitHub is connected (with or without deployment platform)
  // This allows users to see repositories/details as soon as GitHub is connected
  if (hasGitHub || hasDeploymentPlatform) {
    return (
      <ProjectCreationView
        installations={(installations || []) as Tables<"github_installations">[]}
        vercelConnections={(vercelConnections || []) as Tables<"vercel_connections">[]}
        netlifyConnections={(netlifyConnections || []) as Tables<"netlify_connections">[]}
        projects={(projects || []) as Tables<"projects">[]}
      />
    );
  }

  // Show onboarding only if neither service is connected yet
  return (
    <OnboardingTodos
      hasGitHub={hasGitHub}
      hasVercel={hasVercel}
      hasNetlify={hasNetlify}
      installations={(installations || []) as Tables<"github_installations">[]}
      vercelConnections={(vercelConnections || []) as Tables<"vercel_connections">[]}
      netlifyConnections={(netlifyConnections || []) as Tables<"netlify_connections">[]}
    />
  );
}
