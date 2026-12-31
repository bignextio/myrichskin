import { Download } from "lucide-react";
import { useInstall } from "@/lib/install";
import { useT } from "./i18n";

export function Install() {
  const { prompt, safari } = useInstall(), t = useT();
  if (prompt) return <button className="btn-light w-full" onClick={prompt}><Download className="size-5" aria-hidden />{t("Install the app")}</button>;
  if (safari) return <p className="rounded-2xl bg-night-soft p-4 text-base">{safari === "ios" ? t("On iPhone: open this page in Safari, tap Share, then “Add to Home Screen”.") : t("On a Mac in Safari: open the File menu, then “Add to Dock”.")}</p>;
  return null;
}
