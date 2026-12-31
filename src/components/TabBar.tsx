import type { ReactNode } from "react";
/** Bottom bar, like a phone app. Icons with small labels fit every language. */
export const TabBar = ({ label, children }: { label: string; children: ReactNode }) => (
  <nav aria-label={label} className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-[480px] border-t border-line bg-white pb-[env(safe-area-inset-bottom)]"><div className="flex">{children}</div></nav>
);
export const tabClass = (on: boolean) => `flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-center text-xs font-bold leading-tight ${on ? "text-night" : "text-muted"}`;
export const TabIcon = ({ on, children }: { on: boolean; children: ReactNode }) => <span className={`grid h-7 w-14 place-content-center rounded-full ${on ? "bg-sun" : ""}`}>{children}</span>;
