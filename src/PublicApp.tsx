// The visitor's side, loaded by index.html. No admin code is imported here, so none of it ships to visitors.
import { useMemo, type ReactNode } from "react";
import { HashRouter } from "react-router-dom";
import { AppProviders, AppInitialization } from "./App";
import { LanguageProvider } from "./i18n";
import { useGo } from "./hooks/useContextParams";
import { HostProvider, type Host, type VisitorLinks } from "./lib/host";
import { VisitorRoutes } from "./pages/VisitorRoutes";

/**
 * On its own page this app is its own host: it can open an exhibit and Explore, which are its own screens,
 * and nothing else. There is no map here, so nothing answers "where" and no "Find where it is" is shown.
 */
const OwnHost = ({ children }: { children: ReactNode }) => {
  const go = useGo();
  const host = useMemo<Host>(() => {
    const text = (v: unknown) => (v === undefined || v === null || v === "" ? undefined : String(v));
    const links: VisitorLinks = {
      canOpen: (name) => name === "item" || name === "browse" || name === "place",
      open: (name, about) => {
        if (name === "item" && text(about?.product)) go("/", { productId: text(about?.product) });
        else if (name === "browse") go("/explore", { kind: text(about?.kind), link: "browse" });
        else if (name === "place") go("/explore", { place: text(about?.place), link: "place" });
        else return false;
        return true;
      },
    };
    return { links };
  }, [go]);
  return <HostProvider value={host}>{children}</HostProvider>;
};

const PublicRoutes = () => {
  // Theme and the SmartLinks API
  AppInitialization();
  return (
    <OwnHost>
      <VisitorRoutes />
    </OwnHost>
  );
};

export const PublicApp = () => (
  <AppProviders>
    <HashRouter>
      <LanguageProvider>
        <main className="min-h-screen bg-background">
          <PublicRoutes />
        </main>
      </LanguageProvider>
    </HashRouter>
  </AppProviders>
);
