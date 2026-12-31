import { createFileRoute } from "@tanstack/react-router";
import { manifest } from "@/lib/manifest";

/** Opens the installed app straight on this customer's plan (iPhone apps can't read Safari's storage). */
export const Route = createFileRoute("/api/manifest/$token")({
  server: { handlers: { GET: async ({ params }) =>
    /^[0-9a-f]{48}$/.test(params.token)
      ? Response.json(manifest(`/p/${params.token}?lang=${(await import("@/lib/lang.server")).requestLang()}`), { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "private, no-store" } })
      : new Response("Not found", { status: 404 }) } },
});
