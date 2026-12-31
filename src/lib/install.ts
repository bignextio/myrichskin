import { useEffect, useState, useSyncExternalStore } from "react";

type InstallEvent = Event & { prompt(): Promise<void> };
let saved: InstallEvent | null = null;
const subs = new Set<() => void>();
const tell = () => subs.forEach((f) => f());
if (typeof window !== "undefined") { // the browser fires this once, often before the button is on screen
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); saved = e as InstallEvent; tell(); });
  addEventListener("appinstalled", () => { saved = null; tell(); });
}
export const isInstalled = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** prompt: Chrome and Edge on phone or computer. ios and mac: Safari, where only the person can add it. */
export function useInstall() {
  const event = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => saved, () => null);
  const [safari, setSafari] = useState<"ios" | "mac" | null>(null);
  useEffect(() => {
    if (isInstalled()) return;
    const ua = navigator.userAgent;
    if (/iphone|ipad/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) setSafari("ios");
    else if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) setSafari("mac");
  }, []);
  return { prompt: event ? () => void event.prompt().then(() => { saved = null; tell(); }) : null, safari };
}
