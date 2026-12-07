import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OfferLup | Real Estate Marketplace",
    short_name: "OfferLup",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#203d9e",
    icons: [
      { src: "/brand/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
