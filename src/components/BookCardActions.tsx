"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Heart, ShoppingBag } from "lucide-react";

function launchFlyingBookCard({
  sourceEl,
  coverUrl,
  title,
  priceText,
}: {
  sourceEl: HTMLElement;
  coverUrl: string | null;
  title: string;
  priceText: string;
}) {
  const target = document.getElementById("gulzar-header-cart");
  if (!target) return;

  const srcRect = sourceEl.getBoundingClientRect();
  const tgtRect = target.getBoundingClientRect();

  const cardWidth = Math.min(190, Math.max(150, srcRect.width * 0.88));
  const startX = srcRect.left + srcRect.width / 2 - cardWidth / 2;
  const startY = srcRect.top + 8;
  const endX = tgtRect.left + tgtRect.width / 2 - cardWidth / 2;
  const endY = tgtRect.top + tgtRect.height / 2 - 90;

  const flyer = document.createElement("div");
  flyer.style.position = "fixed";
  flyer.style.left = `${startX}px`;
  flyer.style.top = `${startY}px`;
  flyer.style.width = `${cardWidth}px`;
  flyer.style.zIndex = "9999";
  flyer.style.pointerEvents = "none";
  flyer.style.borderRadius = "20px";
  flyer.style.background = "#FFFFFF";
  flyer.style.border = "2px solid #0095D9";
  flyer.style.boxShadow = "0 24px 48px rgba(10, 102, 166, 0.32)";
  flyer.style.overflow = "hidden";
  flyer.style.transformOrigin = "center center";
  flyer.style.willChange = "transform, opacity";

  const imgHtml = coverUrl
    ? `<img src="${coverUrl}" alt="" style="width:100%;aspect-ratio:2/3;object-fit:cover;display:block;" />`
    : `<div style="width:100%;aspect-ratio:2/3;background:linear-gradient(135deg,#0095D9,#0A66A6);"></div>`;

  const safeTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const safePrice = priceText.replace(/</g, "&lt;").replace(/>/g, "&gt;");

  flyer.innerHTML = `
    ${imgHtml}
    <div style="padding:8px 10px;background:#FFFFFF;">
      <div style="font-size:12px;font-weight:700;color:#141414;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeTitle}</div>
      <div style="font-size:11px;font-weight:700;color:#0A66A6;margin-top:2px;">${safePrice}</div>
    </div>
  `;

  document.body.appendChild(flyer);

  const dx = endX - startX;
  const dy = endY - startY;

  const anim = flyer.animate(
    [
      { transform: "translate(0px, 0px) scale(1) rotate(0deg)", opacity: 1, offset: 0 },
      {
        transform: "translate(0px, -28px) scale(1.06) rotate(-2deg)",
        opacity: 1,
        offset: 0.16,
      },
      {
        transform: `translate(${dx * 0.42}px, ${dy * 0.35 - 55}px) scale(0.72) rotate(-5deg)`,
        opacity: 0.98,
        offset: 0.52,
      },
      {
        transform: `translate(${dx * 0.82}px, ${dy * 0.82 - 12}px) scale(0.34) rotate(4deg)`,
        opacity: 0.85,
        offset: 0.84,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(0.12) rotate(8deg)`,
        opacity: 0,
        offset: 1,
      },
    ],
    {
      duration: 1150,
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
      fill: "forwards",
    }
  );

  // Open the Cart mouth right before the book reaches it so it swallows it smoothly
  setTimeout(() => {
    window.dispatchEvent(new Event("gulzar:swallow-cart"));
  }, 720);

  anim.onfinish = () => {
    flyer.remove();
  };
}

function launchFlyingHeart(sourceEl: HTMLElement) {
  const target = document.getElementById("gulzar-header-wishlist");
  if (!target) return;

  const srcRect = sourceEl.getBoundingClientRect();
  const tgtRect = target.getBoundingClientRect();

  const startX = srcRect.left + srcRect.width / 2 - 24;
  const startY = srcRect.top + srcRect.height / 2 - 24;
  const dx = tgtRect.left + tgtRect.width / 2 - 24 - startX;
  const dy = tgtRect.top + tgtRect.height / 2 - 24 - startY;

  const flyer = document.createElement("div");
  flyer.style.position = "fixed";
  flyer.style.left = `${startX}px`;
  flyer.style.top = `${startY}px`;
  flyer.style.width = "48px";
  flyer.style.height = "48px";
  flyer.style.zIndex = "9999";
  flyer.style.pointerEvents = "none";
  flyer.style.borderRadius = "9999px";
  flyer.style.background = "rgba(255, 241, 242, 0.96)";
  flyer.style.border = "2px solid #D91B5C";
  flyer.style.boxShadow = "0 18px 36px rgba(217, 27, 92, 0.38)";
  flyer.style.display = "flex";
  flyer.style.alignItems = "center";
  flyer.style.justifyContent = "center";
  flyer.style.willChange = "transform, opacity";
  flyer.innerHTML = `<svg viewBox="0 0 24 24" fill="#D91B5C" width="26" height="26"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
  document.body.appendChild(flyer);

  const anim = flyer.animate(
    [
      { transform: "translate(0px, 0px) scale(1) rotate(0deg)", opacity: 1, offset: 0 },
      { transform: "translate(0px, -24px) scale(1.25) rotate(-8deg)", opacity: 1, offset: 0.16 },
      {
        transform: `translate(${dx * 0.44}px, ${dy * 0.35 - 50}px) scale(0.95) rotate(-4deg)`,
        opacity: 0.98,
        offset: 0.52,
      },
      {
        transform: `translate(${dx * 0.84}px, ${dy * 0.84 - 10}px) scale(0.5) rotate(6deg)`,
        opacity: 0.85,
        offset: 0.84,
      },
      {
        transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(10deg)`,
        opacity: 0,
        offset: 1,
      },
    ],
    {
      duration: 1100,
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
      fill: "forwards",
    }
  );

  setTimeout(() => {
    window.dispatchEvent(new Event("gulzar:swallow-wish"));
  }, 680);

  anim.onfinish = () => flyer.remove();
}

export function BookCardWishlistButton({ bookId }: { bookId: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    const prevSaved = saved;
    const nextSaved = !prevSaved;
    setSaved(nextSaved);

    if (nextSaved) launchFlyingHeart(e.currentTarget);
    window.dispatchEvent(
      new CustomEvent("gulzar:optimistic-delta", {
        detail: { wishlistDelta: nextSaved ? 1 : -1 },
      })
    );

    fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId }),
    })
      .then(async (res) => {
        if (res.status === 401) {
          setSaved(prevSaved);
          window.dispatchEvent(new Event("gulzar:counts-changed"));
          router.push("/login");
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (res.ok) {
          setSaved(Boolean(json.saved));
        } else {
          setSaved(prevSaved);
        }
        window.dispatchEvent(new Event("gulzar:counts-changed"));
      })
      .catch(() => {
        setSaved(prevSaved);
        window.dispatchEvent(new Event("gulzar:counts-changed"));
      });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Save to wishlist"
      className={`absolute top-2 right-2 z-20 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-sm transition-all duration-150 ${
        saved
          ? "bg-[#D91B5C] text-white scale-110"
          : "bg-white/90 text-[#D91B5C] hover:bg-rose-50 hover:scale-105"
      }`}
    >
      <Heart className={`w-4 h-4 ${saved ? "fill-white" : ""}`} />
    </button>
  );
}

export function BookCardAddButton({
  editionId,
  title,
  coverUrl,
  priceText,
}: {
  editionId: string;
  title: string;
  coverUrl: string | null;
  priceText: string;
}) {
  const [added, setAdded] = useState(false);

  function handleAdd(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    const cardEl = e.currentTarget.closest(".clay-card") as HTMLElement | null;
    if (cardEl) {
      launchFlyingBookCard({ sourceEl: cardEl, coverUrl, title, priceText });
    }

    setAdded(true);
    window.dispatchEvent(
      new CustomEvent("gulzar:optimistic-delta", { detail: { cartDelta: 1 } })
    );
    setTimeout(() => setAdded(false), 1200);

    fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editionId, quantity: 1 }),
    })
      .then(() => {
        window.dispatchEvent(new Event("gulzar:counts-changed"));
      })
      .catch(() => {
        window.dispatchEvent(new Event("gulzar:counts-changed"));
      });
  }

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`w-full mt-2 py-2 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
        added
          ? "bg-[#65A30D] text-white shadow-sm"
          : "clay-btn-primary text-white"
      }`}
    >
      {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
      <span>{added ? "Added!" : "Add to Cart"}</span>
    </button>
  );
}
