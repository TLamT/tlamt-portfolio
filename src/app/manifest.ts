import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TLamT · Side Projects",
    short_name: "TLamT",
    description:
      "香港人 TLamT 收工後整嘅 web 嘢 —— 壽司郎排隊、2048、巴士同天氣。",
    start_url: "/",
    display: "standalone",
    background_color: "#0f0b1a",
    theme_color: "#0f0b1a",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  }
}
