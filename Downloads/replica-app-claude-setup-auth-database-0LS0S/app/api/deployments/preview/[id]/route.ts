import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getVercelDeploymentStatus, deleteVercelDeployment } from "@/lib/vercel";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resolvedParams = await Promise.resolve(params);
  const { data: deployment, error } = await supabase
    .from("preview_deployments")
    .select("*")
    .eq("id", resolvedParams.id)
    .eq("user_id", user.id)
    .single();

  if (error || !deployment) {
    return NextResponse.json(
      { error: "Deployment not found" },
      { status: 404 }
    );
  }

  if (deployment.status === "building" && deployment.vercel_deployment_id) {
    try {
      const vercelStatus = await getVercelDeploymentStatus(
        deployment.vercel_deployment_id
      );

      if (vercelStatus.status !== "building") {
        const updateData: any = { status: vercelStatus.status };
        if (vercelStatus.url) updateData.vercel_deployment_url = vercelStatus.url;
        if (vercelStatus.status === "ready")
          updateData.ready_at = new Date().toISOString();
        if (vercelStatus.error) updateData.status_message = vercelStatus.error;

        await supabase
          .from("preview_deployments")
          .update(updateData)
          .eq("id", resolvedParams.id);

        return NextResponse.json({ ...deployment, ...updateData });
      }
    } catch (e) {
      // Vercel API error, return cached status
    }
  }

  return NextResponse.json(deployment);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resolvedParams = await Promise.resolve(params);
  const { data: deployment, error } = await supabase
    .from("preview_deployments")
    .select("*")
    .eq("id", resolvedParams.id)
    .eq("user_id", user.id)
    .single();

  if (error || !deployment) {
    return NextResponse.json(
      { error: "Deployment not found" },
      { status: 404 }
    );
  }

  if (deployment.vercel_deployment_id) {
    try {
      await deleteVercelDeployment(deployment.vercel_deployment_id);
    } catch (e) {
      console.error("Failed to delete Vercel deployment:", e);
    }
  }

  await supabase
    .from("preview_deployments")
    .update({
      status: "deleted",
      deleted_at: new Date().toISOString(),
    })
    .eq("id", resolvedParams.id);

  return NextResponse.json({ success: true });
}
