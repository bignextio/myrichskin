import { site } from "@/config/site";

export const manifest = (start_url: string) => ({
  id: "/", name: `${site.name}: my skin plan`, short_name: site.name, description: "Your daily skin routine and check-ins.",
  start_url, scope: "/", display: "standalone", orientation: "portrait", background_color: "#ffffff", theme_color: "#ffc629", lang: "en-IN",
  categories: ["beauty", "lifestyle"], launch_handler: { client_mode: "navigate-existing" },
  shortcuts: [{ name: "Ask Mira", url: "/chat" }, { name: "My plan", url: "/open" }],
  screenshots: [{ src: "/shot-wide.png", sizes: "1280x800", type: "image/png", form_factor: "wide" }, { src: "/shot-phone.png", sizes: "780x1688", type: "image/png", form_factor: "narrow" }],
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});
