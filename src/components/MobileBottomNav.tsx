import Link from "next/link";
import { Home, Search, ShoppingBag, BookOpen, User } from "lucide-react";

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-zinc-200 grid grid-cols-5 h-16"
    >
      <Link href="/" className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-700">
        <Home className="w-5 h-5" />
        <span>Home</span>
      </Link>
      <Link href="/search" className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-700">
        <Search className="w-5 h-5" />
        <span>Search</span>
      </Link>
      <Link href="/cart" className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-700">
        <ShoppingBag className="w-5 h-5" />
        <span>Cart</span>
      </Link>
      <Link href="/account/library" className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-700">
        <BookOpen className="w-5 h-5" />
        <span>My Library</span>
      </Link>
      <Link href="/account" className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-700">
        <User className="w-5 h-5" />
        <span>Account</span>
      </Link>
    </nav>
  );
}
