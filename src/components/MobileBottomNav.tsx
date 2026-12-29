"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, ShoppingBag, Library, User } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const load = () => {
      fetch("/api/account/me", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { cartCount: 0 }))
        .then((j) => setCartCount(Number(j.cartCount ?? 0)))
        .catch(() => {});
    };
    load();
    window.addEventListener("gulzar:counts-changed", load);
    return () => window.removeEventListener("gulzar:counts-changed", load);
  }, [pathname]);

  const items = [
    { href: "/", label: "Home", Icon: Home },
    { href: "/books", label: "Catalog", Icon: BookOpen },
    { href: "/cart", label: "Cart", Icon: ShoppingBag, badge: cartCount },
    { href: "/account/card", label: "Card", Icon: Library },
    { href: "/account", label: "Account", Icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200/90 shadow-[0_-8px_24px_rgba(15,23,42,0.06)] grid grid-cols-5 h-16 px-1"
    >
      {items.map(({ href, label, Icon, badge }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
              active ? "text-[#0A66A6]" : "text-zinc-500"
            }`}
          >
            <div
              className={`relative p-1.5 rounded-xl ${
                active ? "bg-sky-50 text-[#0A66A6]" : ""
              }`}
            >
              <Icon className="w-5 h-5" />
              {badge != null && badge > 0 && (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0A66A6] text-white text-[9px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </div>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
