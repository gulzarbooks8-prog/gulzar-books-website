"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PwaInstallPrompt({ appName }: { appName: string }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosHint, setIsIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    if (sessionStorage.getItem("gulzar_pwa_dismissed") === "1") {
      setDismissed(true);
      return;
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    if (isIos) {
      setIsIosHint(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsIosHint(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (dismissed || (!deferredPrompt && !isIosHint)) return null;

  function dismiss() {
    setDismissed(true);
    sessionStorage.setItem("gulzar_pwa_dismissed", "1");
  }

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  return (
    <div className="fixed bottom-20 md:bottom-5 right-3 left-3 sm:left-auto sm:w-88 z-50 clay-surface bg-white/95 backdrop-blur-md p-3.5 border border-sky-200/80 shadow-2xl flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <img
          src="/icon.png"
          alt={appName}
          className="w-10 h-10 rounded-xl object-contain bg-sky-50 p-1 shrink-0"
        />
        <div className="min-w-0">
          <div className="text-xs font-bold text-zinc-900 truncate">Install {appName}</div>
          {deferredPrompt ? (
            <div className="text-[11px] text-zinc-500 truncate">
              Add to your home screen for app mode
            </div>
          ) : (
            <div className="text-[11px] text-zinc-600 flex items-center gap-1">
              <span>Tap</span>
              <Share className="w-3 h-3 text-[#0A66A6]" />
              <span>then &ldquo;Add to Home Screen&rdquo;</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            type="button"
            onClick={install}
            className="clay-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            Install
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="p-1.5 rounded-xl text-zinc-400 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
