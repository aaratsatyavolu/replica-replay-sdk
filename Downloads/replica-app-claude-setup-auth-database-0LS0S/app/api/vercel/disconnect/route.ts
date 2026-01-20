import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { connectionId } = body;

  if (connectionId) {
    // Delete specific connection
    await supabase
      .from("vercel_connections")
      .delete()
      .eq("id", connectionId)
      .eq("user_id", user.id);
  } else {
    // Delete all connections
    await supabase
      .from("vercel_connections")
      .delete()
      .eq("user_id", user.id);
  }

  return NextResponse.json({ success: true });
}
