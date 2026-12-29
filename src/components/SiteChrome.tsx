"use client";

import { usePathname } from "next/navigation";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { MobileBottomNav } from "@/components/MobileBottomNav";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAccountDashboard = pathname.startsWith("/account");

  if (isAccountDashboard) {
    return <main className="min-h-screen bg-white">{children}</main>;
  }

  return (
    <div className="min-h-full flex flex-col bg-white pb-16 md:pb-0">
      <StoreHeader />
      <main className="flex-1 bg-white">{children}</main>
      <StoreFooter />
      <MobileBottomNav />
    </div>
  );
}
