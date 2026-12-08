import type { MetadataRoute } from "next";

/** Makes the site installable as an app on Windows, Mac, Android and iPhone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VirusGuard 2026",
    short_name: "VirusGuard",
    description: "Free antivirus scanner that removes the virus and keeps your file.",
    start_url: "/scan",
    display: "standalone",
    background_color: "#05070f",
    theme_color: "#05070f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
