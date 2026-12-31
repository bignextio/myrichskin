import { createRouter } from "@tanstack/react-router";
import { useT } from "./components/i18n";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => createRouter({
  routeTree, scrollRestoration: true, defaultViewTransition: true,
  defaultErrorComponent: () => <Message title="Something went wrong" text="Please check your connection and try again." reload />,
  defaultNotFoundComponent: () => <Message title="We can't find that page" text="The link may be incomplete." />,
});

export function Message({ title, text, reload }: { title: string; text: string; reload?: boolean }) {
  const t = useT();
  return (
    <main className="wrap grid min-h-[70vh] content-center gap-4">
      <h1 className="text-3xl">{t(title)}</h1><p>{t(text)}</p>
      {reload ? <button className="btn" onClick={() => location.reload()}>{t("Try again")}</button> : <a className="btn" href="/">{t("Go to the start")}</a>}
    </main>
  );
}
