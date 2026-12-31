import { createRootRoute, HeadContent, Outlet, Scripts, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { useLang } from "@/components/i18n";
import { getLang } from "@/lib/api";
import "@/lib/install";
import css from "../styles.css?url";

export const Route = createRootRoute({
  loader: () => getLang(),
  staleTime: Infinity, // changing language reloads the page
  head: () => ({
    meta: [
      { charSet: "utf-8" }, { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "myrichskin: a 30-day skin plan for your skin and budget" },
      { name: "description", content: "Answer 8 quick questions and get a simple morning and night routine for ₹399." },
      { name: "theme-color", content: "#ffc629" }, { name: "apple-mobile-web-app-capable", content: "yes" }, { name: "apple-mobile-web-app-title", content: "myrichskin" },
    ],
    links: [{ rel: "stylesheet", href: css }, { rel: "icon", type: "image/png", href: "/icon-192.png" }, { rel: "apple-touch-icon", href: "/apple-touch-icon.png" }],
  }),
  shellComponent: Html,
  component: Root,
});

function Html({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  return <html lang={`${lang}-IN`}><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}

function Root() {
  useEffect(() => { if (import.meta.env.PROD) void navigator.serviceWorker?.register("/sw.js"); }, []);
  const wide = useRouterState({ select: (s) => s.location.pathname.startsWith("/admin") });
  return wide ? <div className="min-h-dvh bg-white"><Outlet /></div> : <div className="app"><Outlet /></div>;
}
