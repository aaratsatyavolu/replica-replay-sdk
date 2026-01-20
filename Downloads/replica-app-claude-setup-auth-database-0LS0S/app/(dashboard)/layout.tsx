import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/dashboard/Sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Get user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name, avatar_url")
    .eq("id", user.id)
    .single();

  const userInfo = {
    email: profile?.email || user.email || "",
    full_name: profile?.full_name || null,
    avatar_url: profile?.avatar_url || null,
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar user={userInfo} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
