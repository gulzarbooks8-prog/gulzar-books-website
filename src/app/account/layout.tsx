import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AccountShellClient } from "@/components/AccountShellClient";

async function AccountShell({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, is_verified, avatar_asset_id, account_type")
    .eq("id", user.id)
    .single();

  if (profile?.account_type === "staff") {
    redirect("/login");
  }

  const displayName = profile?.full_name || user.email?.split("@")[0] || "Reader";
  const initials = displayName
    .split(" ")
    .map((s: string) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <AccountShellClient
      displayName={displayName}
      email={user.email ?? ""}
      initials={initials}
      isVerified={Boolean(profile?.is_verified)}
      avatarAssetId={profile?.avatar_asset_id ?? null}
    >
      {children}
    </AccountShellClient>
  );
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">
          Loading account...
        </div>
      }
    >
      <AccountShell>{children}</AccountShell>
    </Suspense>
  );
}
