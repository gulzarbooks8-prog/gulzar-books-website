import Link from "next/link";
import { ShieldCheck, BookOpen, Library, Truck } from "lucide-react";

export function StoreFooter() {
  return (
    <footer className="hidden md:block bg-white border-t border-zinc-200 mt-16">
      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 py-12 space-y-10">
        {/* Trust Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-8 border-b border-zinc-100">
          <div className="clay-card p-4 flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#0095D9] shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-[#141414]">Print &amp; Digital</div>
              <div className="text-zinc-500">Hardcover, Paperback, PDF &amp; EPUB</div>
            </div>
          </div>
          <div className="clay-card p-4 flex items-center gap-3">
            <Library className="w-5 h-5 text-[#65A30D] shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-[#141414]">Lending Library</div>
              <div className="text-zinc-500">Reserve &amp; renew online</div>
            </div>
          </div>
          <div className="clay-card p-4 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#D91B5C] shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-[#141414]">Verified Receipts</div>
              <div className="text-zinc-500">Official PDF invoices &amp; private R2</div>
            </div>
          </div>
          <div className="clay-card p-4 flex items-center gap-3">
            <Truck className="w-5 h-5 text-[#F15A24] shrink-0" />
            <div className="text-xs">
              <div className="font-semibold text-[#141414]">Delivery or Pickup</div>
              <div className="text-zinc-500">Home shipping or store desk</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div>
            <img
              src="/gulzar-logo.png"
              alt="Gulzar Books"
              className="h-24 w-auto mb-3 mix-blend-multiply"
            />
            <p className="text-zinc-600 leading-relaxed max-w-xs">
              An international bookstore and lending library offering print editions, licensed digital books, and community reading programs.
            </p>
          </div>
          <div>
            <h3 className="font-serif font-semibold text-base text-[#141414] mb-3">Explore</h3>
            <ul className="space-y-2 text-zinc-600">
              <li><Link href="/books" className="hover:text-[#0095D9]">All Books</Link></li>
              <li><Link href="/offers" className="hover:text-[#D91B5C]">Special Offers</Link></li>
              <li><Link href="/news" className="hover:text-[#65A30D]">News &amp; Articles</Link></li>
              <li><Link href="/events" className="hover:text-[#F15A24]">Events</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif font-semibold text-base text-[#141414] mb-3">Reader Account</h3>
            <ul className="space-y-2 text-zinc-600">
              <li><Link href="/account" className="hover:text-[#0095D9]">Dashboard</Link></li>
              <li><Link href="/account/orders" className="hover:text-[#0095D9]">Order Tracking</Link></li>
              <li><Link href="/account/library" className="hover:text-[#0095D9]">Digital Library</Link></li>
              <li><Link href="/account/loans" className="hover:text-[#0095D9]">Loans &amp; Reservations</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-serif font-semibold text-base text-[#141414] mb-3">Store &amp; Policies</h3>
            <ul className="space-y-2 text-zinc-600">
              <li><Link href="/about" className="hover:text-[#0095D9]">About Gulzar Books</Link></li>
              <li><Link href="/contact" className="hover:text-[#0095D9]">Contact &amp; Hours</Link></li>
              <li><Link href="/faq" className="hover:text-[#0095D9]">FAQ</Link></li>
              <li><Link href="/policies" className="hover:text-[#0095D9]">Shipping, Loans &amp; Privacy</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-zinc-100 py-5 text-center text-xs text-zinc-500">
        © 2026 Gulzar Books. All rights reserved.
      </div>
      <div className="h-1 w-full bg-gradient-to-r from-[#FBB03B] via-[#7AC143] via-[#00AEEF] via-[#D91B5C] to-[#F15A24]" />
    </footer>
  );
}
