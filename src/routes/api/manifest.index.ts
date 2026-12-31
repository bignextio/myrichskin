import { createFileRoute } from "@tanstack/react-router";
import { manifest } from "@/lib/manifest";

export const Route = createFileRoute("/api/manifest/")({
  server: { handlers: { GET: () => Response.json(manifest("/?app=1"), { headers: { "Content-Type": "application/manifest+json" } }) } },
});
