import type { MetadataRoute } from "next";
import { APP } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP.fullName,
    short_name: APP.name,
    description: APP.description,
    lang: "ko",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#f6f8fc",
    theme_color: "#0f1d40",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
