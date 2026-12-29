import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gulzar Books — Bookstore & Lending Library",
    short_name: "Gulzar Books",
    description:
      "Discover print editions, digital PDF & EPUB books, and 3/6/12-month lending library passes at Gulzar Books Quetta.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFFFFF",
    theme_color: "#0A66A6",
    categories: ["books", "education", "shopping"],
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/gulzar-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
